import { test, expect } from "@jest/globals";

import Lexer from "../../src/lexer/lexer.js";
import Parser from "../../src/parser/parser.js";


function parse(source) {
    const lexer = new Lexer(source);
    const tokens = lexer.tokenizeAll();

    const parser = new Parser(tokens);

    return parser.parseProgram();
}


// --------------------------------------------------
// 1. Number literal
// --------------------------------------------------

test("parses a number literal", () => {
    const ast = parse("10");

    expect(ast.type).toBe("Program");
    expect(ast.body).toHaveLength(1);

    expect(ast.body[0]).toEqual({
        type: "NumberLiteral",
        value: 10
    });
});


// --------------------------------------------------
// 2. Identifier
// --------------------------------------------------

test("parses an identifier", () => {
    const ast = parse("result");

    expect(ast.body[0]).toEqual({
        type: "Identifier",
        name: "result"
    });
});


// --------------------------------------------------
// 3. Binary expression
// --------------------------------------------------

test("parses addition expression", () => {
    const ast = parse("a + b");

    expect(ast.body[0]).toEqual({
        type: "BinaryExpression",
        left: {
            type: "Identifier",
            name: "a"
        },
        operator: "+",
        right: {
            type: "Identifier",
            name: "b"
        }
    });
});


// --------------------------------------------------
// 4. Operator precedence
// --------------------------------------------------

test("respects multiplication precedence", () => {
    const ast = parse("a + b * c");

    expect(ast.body[0]).toEqual({
        type: "BinaryExpression",
        left: {
            type: "Identifier",
            name: "a"
        },
        operator: "+",
        right: {
            type: "BinaryExpression",
            left: {
                type: "Identifier",
                name: "b"
            },
            operator: "*",
            right: {
                type: "Identifier",
                name: "c"
            }
        }
    });
});


// --------------------------------------------------
// 5. Variable declaration
// --------------------------------------------------

test("parses variable declaration", () => {
    const ast = parse("cont num = 10");

    expect(ast.body[0]).toEqual({
        type: "VariableDeclaration",
        name: "num",
        initializer: {
            type: "NumberLiteral",
            value: 10
        }
    });
});


// --------------------------------------------------
// 6. Variable declaration with expression
// --------------------------------------------------

test("parses variable declaration with binary expression", () => {
    const ast = parse("cont result = a + b");

    expect(ast.body[0]).toEqual({
        type: "VariableDeclaration",
        name: "result",
        initializer: {
            type: "BinaryExpression",
            left: {
                type: "Identifier",
                name: "a"
            },
            operator: "+",
            right: {
                type: "Identifier",
                name: "b"
            }
        }
    });
});


// --------------------------------------------------
// 7. Print statement
// --------------------------------------------------

test("parses krlout statement", () => {
    const ast = parse("krlout(result)");

    expect(ast.body[0]).toEqual({
        type: "PrintStatement",
        expression: {
            type: "Identifier",
            name: "result"
        }
    });
});


// --------------------------------------------------
// 8. Function call
// --------------------------------------------------

test("parses function call", () => {
    const ast = parse("add(10, 20)");

    expect(ast.body[0]).toEqual({
        type: "CallExpression",
        callee: {
            type: "Identifier",
            name: "add"
        },
        arguments: [
            {
                type: "NumberLiteral",
                value: 10
            },
            {
                type: "NumberLiteral",
                value: 20
            }
        ]
    });
});


// --------------------------------------------------
// 9. Function declaration
// --------------------------------------------------

test("parses function declaration", () => {
    const source = `
        exp add(a, b) {
        }
    `;

    const ast = parse(source);

    expect(ast.body[0]).toEqual({
        type: "FunctionDeclaration",
        name: "add",
        parameters: [
            {
                type: "Identifier",
                name: "a"
            },
            {
                type: "Identifier",
                name: "b"
            }
        ],
        body: []
    });
});


// --------------------------------------------------
// 10. Complete Kural function
// --------------------------------------------------

test("parses complete Kural function", () => {
    const source = `
        exp add(a, b) {
            cont result = a + b
            krlout(result)
        }
    `;

    const ast = parse(source);

    expect(ast.body[0]).toEqual({
        type: "FunctionDeclaration",
        name: "add",

        parameters: [
            {
                type: "Identifier",
                name: "a"
            },
            {
                type: "Identifier",
                name: "b"
            }
        ],

        body: [
            {
                type: "VariableDeclaration",
                name: "result",
                initializer: {
                    type: "BinaryExpression",
                    left: {
                        type: "Identifier",
                        name: "a"
                    },
                    operator: "+",
                    right: {
                        type: "Identifier",
                        name: "b"
                    }
                }
            },

            {
                type: "PrintStatement",
                expression: {
                    type: "Identifier",
                    name: "result"
                }
            }
        ]
    });
});


// --------------------------------------------------
// 11. Complete Kural program
// --------------------------------------------------

test("parses complete Kural program", () => {
    const source = `
        exp add(a, b) {
            cont result = a + b
            krlout(result)
        }

        add(10, 20)
    `;

    const ast = parse(source);

    expect(ast.type).toBe("Program");

    expect(ast.body).toHaveLength(2);

    // Function
    expect(ast.body[0].type).toBe("FunctionDeclaration");
    expect(ast.body[0].name).toBe("add");

    // Parameters
    expect(ast.body[0].parameters).toHaveLength(2);
    expect(ast.body[0].parameters[0].name).toBe("a");
    expect(ast.body[0].parameters[1].name).toBe("b");

    // Function body
    expect(ast.body[0].body).toHaveLength(2);

    // Variable declaration
    expect(ast.body[0].body[0].type)
        .toBe("VariableDeclaration");

    expect(ast.body[0].body[0].name)
        .toBe("result");

    // Print statement
    expect(ast.body[0].body[1].type)
        .toBe("PrintStatement");

    // Function call
    expect(ast.body[1].type)
        .toBe("CallExpression");

    expect(ast.body[1].callee.name)
        .toBe("add");

    expect(ast.body[1].arguments).toHaveLength(2);

    expect(ast.body[1].arguments[0].value)
        .toBe(10);

    expect(ast.body[1].arguments[1].value)
        .toBe(20);
});