import fs from "fs";

import Lexer from "../../src/lexer/lexer.js";
import Parser from "../../src/parser/parser.js";
import IRBuilder from "../../src/ir/builder.js";

test("converts Kural program into IR", () => {

    const source = fs.readFileSync(
        "examples/add.krl",
        "utf8"
    );

    // 1. Source → Tokens
    const lexer = new Lexer(source);
    const tokens = lexer.tokenizeAll();

    // 2. Tokens → AST
    const parser = new Parser(tokens);
    const ast = parser.parseProgram();

    // 3. AST → IR
    const builder = new IRBuilder();
    const ir = builder.build(ast);

    console.log("\n========== IR ==========");
    console.log(JSON.stringify(ir, null, 2));

    expect(ir.length).toBeGreaterThan(0);

    expect(ir[0]).toEqual({
        op: "FUNCTION",
        value: "add"
    });

    expect(ir).toContainEqual({
        op: "PARAM",
        value: "a"
    });

    expect(ir).toContainEqual({
        op: "PARAM",
        value: "b"
    });

    expect(ir).toContainEqual({
        op: "LOAD",
        value: "a"
    });

    expect(ir).toContainEqual({
        op: "LOAD",
        value: "b"
    });

    expect(ir).toContainEqual({
        op: "ADD",
        value: null
    });

    expect(ir).toContainEqual({
        op: "STORE",
        value: "result"
    });

    expect(ir).toContainEqual({
        op: "PRINT",
        value: null
    });

    expect(ir).toContainEqual({
        op: "CONST",
        value: 10
    });

    expect(ir).toContainEqual({
        op: "CONST",
        value: 20
    });

    expect(ir).toContainEqual({
        op: "END_FUNCTION",
        value: null
    });

});