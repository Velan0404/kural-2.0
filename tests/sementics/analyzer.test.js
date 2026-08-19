import { test, expect } from "@jest/globals";

import Lexer from "../../src/lexer/lexer.js";
import Parser from "../../src/parser/parser.js";
import Analyzer from "../../src/semantic/analyzer.js";


function analyze(source) {
    const lexer = new Lexer(source);

    const tokens = lexer.tokenizeAll();

    const parser = new Parser(tokens);

    const ast = parser.parseProgram();

    const analyzer = new Analyzer(ast);

    analyzer.analyze();

    return ast;
}


// --------------------------------------------------
// 1. Valid variable
// --------------------------------------------------

test("accepts a valid variable declaration", () => {
    expect(() => {
        analyze(`
            cont num = 10
        `);
    }).not.toThrow();
});


// --------------------------------------------------
// 2. Valid function
// --------------------------------------------------

test("accepts a valid function", () => {
    expect(() => {
        analyze(`
            exp add(a, b) {
                cont result = a + b
                krlout(result)
            }
        `);
    }).not.toThrow();
});


// --------------------------------------------------
// 3. Valid function call
// --------------------------------------------------

test("accepts a valid function call", () => {
    expect(() => {
        analyze(`
            exp add(a, b) {
                cont result = a + b
            }

            add(10, 20)
        `);
    }).not.toThrow();
});


// --------------------------------------------------
// 4. Undefined variable
// --------------------------------------------------

test("rejects an undefined variable", () => {
    expect(() => {
        analyze(`
            exp add(a, b) {
                cont result = x + y
            }
        `);
    }).toThrow(/Variable 'x' is not defined/);
});


// --------------------------------------------------
// 5. Undefined function
// --------------------------------------------------

test("rejects an undefined function", () => {
    expect(() => {
        analyze(`
            multiply(10, 20)
        `);
    }).toThrow(/Function 'multiply' is not defined/);
});


// --------------------------------------------------
// 6. Too few arguments
// --------------------------------------------------

test("rejects too few function arguments", () => {
    expect(() => {
        analyze(`
            exp add(a, b) {
            }

            add(10)
        `);
    }).toThrow(
        /Function 'add' expects 2 argument\(s\), but 1 were provided/
    );
});


// --------------------------------------------------
// 7. Too many arguments
// --------------------------------------------------

test("rejects too many function arguments", () => {
    expect(() => {
        analyze(`
            exp add(a, b) {
            }

            add(10, 20, 30)
        `);
    }).toThrow(
        /Function 'add' expects 2 argument\(s\), but 3 were provided/
    );
});


// --------------------------------------------------
// 8. Duplicate variable
// --------------------------------------------------

test("rejects duplicate variable declarations", () => {
    expect(() => {
        analyze(`
            exp test(a) {
                cont num = 10
                cont num = 20
            }
        `);
    }).toThrow(
        /Variable 'num' is already declared/
    );
});


// --------------------------------------------------
// 9. Duplicate parameter
// --------------------------------------------------

test("rejects duplicate parameters", () => {
    expect(() => {
        analyze(`
            exp add(a, a) {
            }
        `);
    }).toThrow(
        /Parameter 'a' is already declared/
    );
});


// --------------------------------------------------
// 10. Complete valid Kural program
// --------------------------------------------------

test("accepts complete Kural program", () => {
    expect(() => {
        analyze(`
            exp add(a, b) {
                cont result = a + b
                krlout(result)
            }

            add(10, 20)
        `);
    }).not.toThrow();
});