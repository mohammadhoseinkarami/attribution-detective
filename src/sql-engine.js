/**
 * Lightweight, zero-dependency in-browser SQL engine for Analyst Mode.
 * Supports: SELECT [DISTINCT], FROM, [INNER|LEFT] JOIN ... ON, WHERE,
 * GROUP BY, HAVING, ORDER BY [ASC|DESC], LIMIT, aggregates (COUNT, SUM, AVG,
 * MIN, MAX), scalar functions (ROUND, ABS, COALESCE, LOWER, UPPER), CASE WHEN,
 * arithmetic (+ - * /), comparison/logical operators, LIKE, IN, BETWEEN, IS NULL.
 */

(function (globalScope) {
  "use strict";

  const KEYWORDS = new Set([
    "SELECT", "DISTINCT", "FROM", "WHERE", "JOIN", "INNER", "LEFT", "OUTER", "ON",
    "GROUP", "BY", "HAVING", "ORDER", "ASC", "DESC", "LIMIT", "AS",
    "AND", "OR", "NOT", "IS", "NULL", "IN", "LIKE", "BETWEEN",
    "CASE", "WHEN", "THEN", "ELSE", "END", "TRUE", "FALSE",
  ]);

  const AGG_FUNCS = new Set(["COUNT", "SUM", "AVG", "MIN", "MAX"]);

  function tokenize(sql) {
    const tokens = [];
    let i = 0;
    const n = sql.length;

    while (i < n) {
      const ch = sql[i];
      if (/\s/.test(ch)) {
        i++;
        continue;
      }
      // Line comment --
      if (ch === "-" && sql[i + 1] === "-") {
        while (i < n && sql[i] !== "\n") i++;
        continue;
      }
      // Block comment /* */
      if (ch === "/" && sql[i + 1] === "*") {
        i += 2;
        while (i < n && !(sql[i] === "*" && sql[i + 1] === "/")) i++;
        i += 2;
        continue;
      }
      // Single-quoted string
      if (ch === "'") {
        let str = "";
        i++;
        while (i < n) {
          if (sql[i] === "'" && sql[i + 1] === "'") {
            str += "'";
            i += 2;
          } else if (sql[i] === "'") {
            i++;
            break;
          } else {
            str += sql[i++];
          }
        }
        tokens.push({ type: "STRING", value: str });
        continue;
      }
      // Double-quoted identifier
      if (ch === '"') {
        let id = "";
        i++;
        while (i < n && sql[i] !== '"') id += sql[i++];
        i++;
        tokens.push({ type: "IDENT", value: id });
        continue;
      }
      // Number
      if (/[0-9]/.test(ch) || (ch === "." && /[0-9]/.test(sql[i + 1] || ""))) {
        let num = "";
        while (i < n && /[0-9.]/.test(sql[i])) num += sql[i++];
        tokens.push({ type: "NUMBER", value: parseFloat(num) });
        continue;
      }
      // Multi-char operators
      const two = sql.slice(i, i + 2);
      if (two === "!=" || two === "<>" || two === "<=" || two === ">=") {
        tokens.push({ type: "OP", value: two });
        i += 2;
        continue;
      }
      // Single-char punctuation/operators
      if ("(),.*;+-/=<>" .includes(ch)) {
        const type = "(),.;".includes(ch) ? "PUNCT" : "OP";
        tokens.push({ type, value: ch });
        i++;
        continue;
      }
      // Identifier or keyword
      if (/[A-Za-z_]/.test(ch)) {
        let word = "";
        while (i < n && /[A-Za-z0-9_]/.test(sql[i])) word += sql[i++];
        const upper = word.toUpperCase();
        if (KEYWORDS.has(upper)) {
          tokens.push({ type: "KW", value: upper });
        } else {
          tokens.push({ type: "IDENT", value: word });
        }
        continue;
      }
      throw new Error(`Unexpected character '${ch}' at position ${i}`);
    }
    return tokens;
  }

  class Parser {
    constructor(tokens) {
      this.tokens = tokens;
      this.pos = 0;
    }

    peek(offset = 0) {
      return this.tokens[this.pos + offset] || null;
    }

    consume() {
      return this.tokens[this.pos++] || null;
    }

    matchKw(kw) {
      const t = this.peek();
      if (t && t.type === "KW" && t.value === kw) {
        this.pos++;
        return true;
      }
      return false;
    }

    expectKw(kw) {
      if (!this.matchKw(kw)) {
        const t = this.peek();
        throw new Error(`Expected ${kw}, got ${t ? t.value : "end of query"}`);
      }
    }

    matchPunct(p) {
      const t = this.peek();
      if (t && t.type === "PUNCT" && t.value === p) {
        this.pos++;
        return true;
      }
      return false;
    }

    parseQuery() {
      this.expectKw("SELECT");
      const distinct = this.matchKw("DISTINCT");
      const selectItems = this.parseSelectList();

      let from = null;
      const joins = [];
      if (this.matchKw("FROM")) {
        from = this.parseTableRef();
        while (true) {
          let joinType = null;
          if (this.matchKw("INNER")) {
            this.expectKw("JOIN");
            joinType = "INNER";
          } else if (this.matchKw("LEFT")) {
            this.matchKw("OUTER");
            this.expectKw("JOIN");
            joinType = "LEFT";
          } else if (this.matchKw("JOIN")) {
            joinType = "INNER";
          } else {
            break;
          }
          const table = this.parseTableRef();
          this.expectKw("ON");
          const on = this.parseExpr();
          joins.push({ type: joinType, table, on });
        }
      }

      let where = null;
      if (this.matchKw("WHERE")) {
        where = this.parseExpr();
      }

      let groupBy = null;
      if (this.matchKw("GROUP")) {
        this.expectKw("BY");
        groupBy = [this.parseExpr()];
        while (this.matchPunct(",")) groupBy.push(this.parseExpr());
      }

      let having = null;
      if (this.matchKw("HAVING")) {
        having = this.parseExpr();
      }

      let orderBy = null;
      if (this.matchKw("ORDER")) {
        this.expectKw("BY");
        orderBy = [];
        do {
          const expr = this.parseExpr();
          let dir = "ASC";
          if (this.matchKw("DESC")) dir = "DESC";
          else this.matchKw("ASC");
          orderBy.push({ expr, dir });
        } while (this.matchPunct(","));
      }

      let limit = null;
      if (this.matchKw("LIMIT")) {
        const tok = this.consume();
        if (!tok || tok.type !== "NUMBER") throw new Error("LIMIT requires a numeric value");
        limit = Math.max(0, Math.floor(tok.value));
      }

      this.matchPunct(";");
      if (this.pos < this.tokens.length) {
        throw new Error(`Unexpected token '${this.peek().value}'`);
      }

      return { distinct, selectItems, from, joins, where, groupBy, having, orderBy, limit };
    }

    parseTableRef() {
      const nameTok = this.consume();
      if (!nameTok || nameTok.type !== "IDENT") {
        throw new Error(`Expected table name, got ${nameTok ? nameTok.value : "end"}`);
      }
      let alias = nameTok.value;
      if (this.matchKw("AS")) {
        const a = this.consume();
        if (!a || a.type !== "IDENT") throw new Error("Expected alias after AS");
        alias = a.value;
      } else {
        const next = this.peek();
        if (next && next.type === "IDENT") {
          alias = this.consume().value;
        }
      }
      return { name: nameTok.value, alias };
    }

    parseSelectList() {
      const items = [];
      do {
        const t = this.peek();
        if (t && t.type === "OP" && t.value === "*") {
          this.consume();
          items.push({ type: "STAR", table: null });
        } else if (
          t && t.type === "IDENT" &&
          this.peek(1)?.type === "PUNCT" && this.peek(1)?.value === "." &&
          this.peek(2)?.type === "OP" && this.peek(2)?.value === "*"
        ) {
          const tbl = this.consume().value;
          this.consume(); // .
          this.consume(); // *
          items.push({ type: "STAR", table: tbl });
        } else {
          const startPos = this.pos;
          const expr = this.parseExpr();
          const endPos = this.pos;
          let alias = null;
          if (this.matchKw("AS")) {
            const a = this.consume();
            if (!a || (a.type !== "IDENT" && a.type !== "STRING")) {
              throw new Error("Expected alias name after AS");
            }
            alias = a.value;
          } else {
            const next = this.peek();
            if (next && next.type === "IDENT") {
              alias = this.consume().value;
            }
          }
          const defaultName = this.inferLabel(expr, startPos, endPos);
          items.push({ type: "EXPR", expr, alias: alias || defaultName });
        }
      } while (this.matchPunct(","));
      return items;
    }

    inferLabel(expr) {
      if (expr.kind === "col") return expr.name;
      if (expr.kind === "call") {
        const argLabel = expr.args[0]?.kind === "star" ? "*" : (expr.args[0]?.name || "");
        return `${expr.fn.toLowerCase()}(${argLabel})`;
      }
      return "expr";
    }

    parseExpr() {
      return this.parseOr();
    }

    parseOr() {
      let left = this.parseAnd();
      while (this.matchKw("OR")) {
        left = { kind: "bin", op: "OR", left, right: this.parseAnd() };
      }
      return left;
    }

    parseAnd() {
      let left = this.parseNot();
      while (this.matchKw("AND")) {
        left = { kind: "bin", op: "AND", left, right: this.parseNot() };
      }
      return left;
    }

    parseNot() {
      if (this.matchKw("NOT")) {
        return { kind: "not", expr: this.parseNot() };
      }
      return this.parseComparison();
    }

    parseComparison() {
      let left = this.parseAdd();
      const t = this.peek();
      if (!t) return left;

      if (this.matchKw("IS")) {
        const negated = this.matchKw("NOT");
        this.expectKw("NULL");
        return { kind: "isnull", expr: left, negated };
      }

      let negated = false;
      if (t.type === "KW" && t.value === "NOT") {
        const next = this.peek(1);
        if (next && next.type === "KW" && (next.value === "IN" || next.value === "LIKE" || next.value === "BETWEEN")) {
          this.consume();
          negated = true;
        }
      }

      if (this.matchKw("IN")) {
        if (!this.matchPunct("(")) throw new Error("Expected '(' after IN");
        const list = [this.parseExpr()];
        while (this.matchPunct(",")) list.push(this.parseExpr());
        if (!this.matchPunct(")")) throw new Error("Expected ')' after IN list");
        return { kind: "in", expr: left, list, negated };
      }

      if (this.matchKw("LIKE")) {
        const pattern = this.parseAdd();
        return { kind: "like", expr: left, pattern, negated };
      }

      if (this.matchKw("BETWEEN")) {
        const low = this.parseAdd();
        this.expectKw("AND");
        const high = this.parseAdd();
        return { kind: "between", expr: left, low, high, negated };
      }

      if (t.type === "OP" && ["=", "!=", "<>", "<", "<=", ">", ">="].includes(t.value)) {
        this.consume();
        const right = this.parseAdd();
        return { kind: "bin", op: t.value, left, right };
      }

      return left;
    }

    parseAdd() {
      let left = this.parseMul();
      while (this.peek()?.type === "OP" && (this.peek().value === "+" || this.peek().value === "-")) {
        const op = this.consume().value;
        left = { kind: "bin", op, left, right: this.parseMul() };
      }
      return left;
    }

    parseMul() {
      let left = this.parseUnary();
      while (this.peek()?.type === "OP" && (this.peek().value === "*" || this.peek().value === "/")) {
        const op = this.consume().value;
        left = { kind: "bin", op, left, right: this.parseUnary() };
      }
      return left;
    }

    parseUnary() {
      if (this.peek()?.type === "OP" && this.peek().value === "-") {
        this.consume();
        return { kind: "neg", expr: this.parseUnary() };
      }
      if (this.peek()?.type === "OP" && this.peek().value === "+") {
        this.consume();
        return this.parseUnary();
      }
      return this.parsePrimary();
    }

    parsePrimary() {
      const t = this.peek();
      if (!t) throw new Error("Unexpected end of expression");

      if (t.type === "NUMBER") {
        this.consume();
        return { kind: "lit", value: t.value };
      }
      if (t.type === "STRING") {
        this.consume();
        return { kind: "lit", value: t.value };
      }
      if (this.matchKw("NULL")) return { kind: "lit", value: null };
      if (this.matchKw("TRUE")) return { kind: "lit", value: true };
      if (this.matchKw("FALSE")) return { kind: "lit", value: false };

      if (this.matchKw("CASE")) {
        const branches = [];
        while (this.matchKw("WHEN")) {
          const cond = this.parseExpr();
          this.expectKw("THEN");
          const val = this.parseExpr();
          branches.push({ cond, val });
        }
        let elseExpr = { kind: "lit", value: null };
        if (this.matchKw("ELSE")) elseExpr = this.parseExpr();
        this.expectKw("END");
        return { kind: "case", branches, elseExpr };
      }

      if (this.matchPunct("(")) {
        const expr = this.parseExpr();
        if (!this.matchPunct(")")) throw new Error("Missing closing ')'");
        return expr;
      }

      if (t.type === "IDENT") {
        const name = this.consume().value;
        // Function call
        if (this.matchPunct("(")) {
          const fn = name.toUpperCase();
          const args = [];
          let distinct = false;
          if (!this.matchPunct(")")) {
            if (this.matchKw("DISTINCT")) distinct = true;
            do {
              if (this.peek()?.type === "OP" && this.peek().value === "*") {
                this.consume();
                args.push({ kind: "star" });
              } else {
                args.push(this.parseExpr());
              }
            } while (this.matchPunct(","));
            if (!this.matchPunct(")")) throw new Error(`Missing ')' in ${name}()`);
          }
          return { kind: "call", fn, args, distinct };
        }
        // table.column
        if (this.matchPunct(".")) {
          const colTok = this.consume();
          if (!colTok || colTok.type !== "IDENT") throw new Error(`Expected column name after ${name}.`);
          return { kind: "col", table: name, name: colTok.value };
        }
        return { kind: "col", table: null, name };
      }

      throw new Error(`Unexpected token '${t.value}' in expression`);
    }
  }

  function containsAggregate(expr) {
    if (!expr) return false;
    switch (expr.kind) {
      case "call":
        if (AGG_FUNCS.has(expr.fn)) return true;
        return expr.args.some(containsAggregate);
      case "bin":
        return containsAggregate(expr.left) || containsAggregate(expr.right);
      case "not":
      case "neg":
      case "isnull":
        return containsAggregate(expr.expr);
      case "in":
        return containsAggregate(expr.expr) || expr.list.some(containsAggregate);
      case "like":
        return containsAggregate(expr.expr) || containsAggregate(expr.pattern);
      case "between":
        return containsAggregate(expr.expr) || containsAggregate(expr.low) || containsAggregate(expr.high);
      case "case":
        return expr.branches.some((b) => containsAggregate(b.cond) || containsAggregate(b.val)) || containsAggregate(expr.elseExpr);
      default:
        return false;
    }
  }

  function resolveCol(rowCtx, table, name) {
    if (table) {
      const tbl = rowCtx.tables[table];
      if (!tbl) throw new Error(`Unknown table or alias '${table}'`);
      return tbl[name] !== undefined ? tbl[name] : null;
    }
    if (rowCtx.aliases && Object.prototype.hasOwnProperty.call(rowCtx.aliases, name)) {
      return rowCtx.aliases[name];
    }
    const matches = [];
    for (const alias of Object.keys(rowCtx.tables)) {
      const obj = rowCtx.tables[alias];
      if (obj && Object.prototype.hasOwnProperty.call(obj, name)) {
        matches.push(obj[name]);
      }
    }
    if (matches.length === 1) return matches[0];
    if (matches.length > 1) {
      // If all equal (e.g., join key), return the value; otherwise require table prefix
      const first = matches[0];
      if (matches.every((m) => m === first)) return first;
      throw new Error(`Ambiguous column '${name}' — qualify it with a table alias (e.g. a.${name})`);
    }
    return null;
  }

  function likeToRegex(pattern) {
    const escaped = String(pattern).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const rx = "^" + escaped.replace(/%/g, ".*").replace(/_/g, ".") + "$";
    return new RegExp(rx, "i");
  }

  function evalExpr(expr, rowCtx, groupRows = null) {
    switch (expr.kind) {
      case "lit":
        return expr.value;
      case "col":
        return resolveCol(rowCtx, expr.table, expr.name);
      case "neg": {
        const v = evalExpr(expr.expr, rowCtx, groupRows);
        return v == null ? null : -Number(v);
      }
      case "not":
        return !evalExpr(expr.expr, rowCtx, groupRows);
      case "isnull": {
        const v = evalExpr(expr.expr, rowCtx, groupRows);
        return expr.negated ? v != null : v == null;
      }
      case "in": {
        const v = evalExpr(expr.expr, rowCtx, groupRows);
        const found = expr.list.some((item) => evalExpr(item, rowCtx, groupRows) === v);
        return expr.negated ? !found : found;
      }
      case "like": {
        const v = evalExpr(expr.expr, rowCtx, groupRows);
        const p = evalExpr(expr.pattern, rowCtx, groupRows);
        if (v == null || p == null) return false;
        const ok = likeToRegex(p).test(String(v));
        return expr.negated ? !ok : ok;
      }
      case "between": {
        const v = evalExpr(expr.expr, rowCtx, groupRows);
        const lo = evalExpr(expr.low, rowCtx, groupRows);
        const hi = evalExpr(expr.high, rowCtx, groupRows);
        const ok = v != null && v >= lo && v <= hi;
        return expr.negated ? !ok : ok;
      }
      case "case": {
        for (const b of expr.branches) {
          if (evalExpr(b.cond, rowCtx, groupRows)) return evalExpr(b.val, rowCtx, groupRows);
        }
        return evalExpr(expr.elseExpr, rowCtx, groupRows);
      }
      case "bin": {
        if (expr.op === "AND") return Boolean(evalExpr(expr.left, rowCtx, groupRows)) && Boolean(evalExpr(expr.right, rowCtx, groupRows));
        if (expr.op === "OR") return Boolean(evalExpr(expr.left, rowCtx, groupRows)) || Boolean(evalExpr(expr.right, rowCtx, groupRows));
        const l = evalExpr(expr.left, rowCtx, groupRows);
        const r = evalExpr(expr.right, rowCtx, groupRows);
        switch (expr.op) {
          case "=": return l == r; // eslint-disable-line eqeqeq
          case "!=":
          case "<>": return l != r; // eslint-disable-line eqeqeq
          case "<": return l != null && r != null && l < r;
          case "<=": return l != null && r != null && l <= r;
          case ">": return l != null && r != null && l > r;
          case ">=": return l != null && r != null && l >= r;
          case "+": return l == null || r == null ? null : Number(l) + Number(r);
          case "-": return l == null || r == null ? null : Number(l) - Number(r);
          case "*": return l == null || r == null ? null : Number(l) * Number(r);
          case "/": return l == null || r == null || Number(r) === 0 ? null : Number(l) / Number(r);
          default: throw new Error(`Unsupported operator ${expr.op}`);
        }
      }
      case "call": {
        const fn = expr.fn;
        if (AGG_FUNCS.has(fn)) {
          const rows = groupRows || [rowCtx];
          if (fn === "COUNT") {
            if (expr.args.length === 1 && expr.args[0].kind === "star") return rows.length;
            let vals = rows.map((r) => evalExpr(expr.args[0], r, null)).filter((v) => v != null);
            if (expr.distinct) vals = Array.from(new Set(vals));
            return vals.length;
          }
          const vals = rows
            .map((r) => evalExpr(expr.args[0], r, null))
            .filter((v) => v != null && !Number.isNaN(Number(v)))
            .map(Number);
          if (vals.length === 0) return null;
          if (fn === "SUM") return Number(vals.reduce((a, b) => a + b, 0).toFixed(6));
          if (fn === "AVG") return Number((vals.reduce((a, b) => a + b, 0) / vals.length).toFixed(4));
          if (fn === "MIN") return Math.min(...vals);
          if (fn === "MAX") return Math.max(...vals);
        }
        const args = expr.args.map((a) => evalExpr(a, rowCtx, groupRows));
        switch (fn) {
          case "ROUND": {
            if (args[0] == null) return null;
            const digits = args[1] != null ? Number(args[1]) : 0;
            const factor = Math.pow(10, digits);
            return Math.round((Number(args[0]) + Number.EPSILON) * factor) / factor;
          }
          case "ABS":
            return args[0] == null ? null : Math.abs(Number(args[0]));
          case "COALESCE":
            return args.find((v) => v != null) ?? null;
          case "LOWER":
            return args[0] == null ? null : String(args[0]).toLowerCase();
          case "UPPER":
            return args[0] == null ? null : String(args[0]).toUpperCase();
          default:
            throw new Error(`Unsupported SQL function '${fn}'`);
        }
      }
      default:
        throw new Error(`Unknown expression node ${expr.kind}`);
    }
  }

  function runSQL(sqlText, tablesMap) {
    const cleaned = (sqlText || "").trim();
    if (!cleaned) throw new Error("Enter a SQL query to run.");

    const tokens = tokenize(cleaned);
    const ast = new Parser(tokens).parseQuery();

    const getTable = (name) => {
      if (Object.prototype.hasOwnProperty.call(tablesMap, name)) return tablesMap[name];
      const match = Object.keys(tablesMap).find((k) => k.toLowerCase() === name.toLowerCase());
      if (match) return tablesMap[match];
      throw new Error(`Table '${name}' not found. Available tables: ${Object.keys(tablesMap).join(", ")}`);
    };

    // 1. FROM + JOIN
    let rows = [];
    const tableOrder = [];
    if (ast.from) {
      const baseRows = getTable(ast.from.name);
      tableOrder.push(ast.from.alias);
      rows = baseRows.map((r) => ({
        tables: { [ast.from.alias]: r },
        sourceIds: r._id ? [{ alias: ast.from.alias, id: r._id }] : [],
      }));

      for (const j of ast.joins) {
        const rightRows = getTable(j.table.name);
        tableOrder.push(j.table.alias);
        const nextRows = [];
        for (const leftRow of rows) {
          let matched = false;
          for (const rr of rightRows) {
            const candidate = {
              tables: { ...leftRow.tables, [j.table.alias]: rr },
              sourceIds: rr._id
                ? [...leftRow.sourceIds, { alias: j.table.alias, id: rr._id }]
                : [...leftRow.sourceIds],
            };
            if (evalExpr(j.on, candidate)) {
              matched = true;
              nextRows.push(candidate);
            }
          }
          if (!matched && j.type === "LEFT") {
            nextRows.push({
              tables: { ...leftRow.tables, [j.table.alias]: {} },
              sourceIds: [...leftRow.sourceIds],
            });
          }
        }
        rows = nextRows;
      }
    } else {
      rows = [{ tables: {}, sourceIds: [] }];
    }

    // 2. WHERE
    if (ast.where) {
      rows = rows.filter((r) => Boolean(evalExpr(ast.where, r)));
    }

    // 3. GROUP BY / AGGREGATION
    const hasAgg =
      Boolean(ast.groupBy) ||
      Boolean(ast.having) ||
      ast.selectItems.some((item) => item.type === "EXPR" && containsAggregate(item.expr));

    let grouped;
    if (hasAgg) {
      const map = new Map();
      if (ast.groupBy && ast.groupBy.length > 0) {
        for (const r of rows) {
          const keyVals = ast.groupBy.map((e) => evalExpr(e, r));
          const key = JSON.stringify(keyVals);
          if (!map.has(key)) map.set(key, []);
          map.get(key).push(r);
        }
        grouped = Array.from(map.values());
      } else {
        grouped = rows.length > 0 ? [rows] : [[]];
      }
      if (ast.having) {
        grouped = grouped.filter((g) => g.length > 0 && Boolean(evalExpr(ast.having, g[0], g)));
      }
    } else {
      grouped = rows.map((r) => [r]);
    }

    // 4. SELECT projection
    let columns = [];
    let outEntries = [];

    for (const grp of grouped) {
      if (grp.length === 0) continue;
      const rep = grp[0];
      const outObj = {};
      const colNames = [];

      for (const item of ast.selectItems) {
        if (item.type === "STAR") {
          const aliases = item.table ? [item.table] : tableOrder;
          for (const a of aliases) {
            const tbl = rep.tables[a];
            if (!tbl) throw new Error(`Unknown table alias '${a}'`);
            for (const k of Object.keys(tbl)) {
              if (k.startsWith("_")) continue;
              const colKey = Object.prototype.hasOwnProperty.call(outObj, k) ? `${a}.${k}` : k;
              outObj[colKey] = tbl[k];
              colNames.push(colKey);
            }
          }
        } else {
          let label = item.alias;
          let idx = 2;
          while (Object.prototype.hasOwnProperty.call(outObj, label)) {
            label = `${item.alias}_${idx++}`;
          }
          outObj[label] = evalExpr(item.expr, rep, hasAgg ? grp : null);
          colNames.push(label);
        }
      }

      if (columns.length === 0) columns = colNames;
      outEntries.push({
        row: outObj,
        ctx: { tables: rep.tables, aliases: outObj },
        grp: hasAgg ? grp : null,
        sourceIds: hasAgg ? [] : rep.sourceIds,
      });
    }

    // 5. DISTINCT
    if (ast.distinct) {
      const seen = new Set();
      outEntries = outEntries.filter((e) => {
        const k = JSON.stringify(e.row);
        if (seen.has(k)) return false;
        seen.add(k);
        return true;
      });
    }

    // 6. ORDER BY
    if (ast.orderBy) {
      outEntries.sort((a, b) => {
        for (const o of ast.orderBy) {
          const va = evalExpr(o.expr, a.ctx, a.grp);
          const vb = evalExpr(o.expr, b.ctx, b.grp);
          if (va === vb) continue;
          if (va == null) return 1;
          if (vb == null) return -1;
          const cmp = typeof va === "number" && typeof vb === "number"
            ? va - vb
            : String(va).localeCompare(String(vb));
          if (cmp !== 0) return o.dir === "DESC" ? -cmp : cmp;
        }
        return 0;
      });
    }

    // 7. LIMIT
    if (ast.limit != null) {
      outEntries = outEntries.slice(0, ast.limit);
    }

    return {
      columns,
      rows: outEntries.map((e) => e.row),
      sourceIds: outEntries.map((e) => e.sourceIds),
    };
  }

  const exported = { runSQL };
  if (typeof module !== "undefined" && module.exports) {
    module.exports = exported;
  } else {
    globalScope.AttributionSQL = exported;
  }
})(typeof window !== "undefined" ? window : globalThis);
