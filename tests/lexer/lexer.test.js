import { test, expect } from "@jest/globals";
import Lexer from "../../src/lexer/lexer.js";

test("tokenizes a complete Kural function", () => {
    const source = `exp add(a, b) {
    cont result = a + b
    krlout(result)
}`;

    const lexer = new Lexer(source);
    const tokens = lexer.tokenizeAll();

    // Check token types
    expect(tokens[0].type).toBe("KEYWORD_EXP");
    expect(tokens[1].type).toBe("IDENTIFIER");
    expect(tokens[2].type).toBe("LEFT_PAREN");
    expect(tokens[3].type).toBe("IDENTIFIER");
    expect(tokens[4].type).toBe("COMMA");
    expect(tokens[5].type).toBe("IDENTIFIER");
    expect(tokens[6].type).toBe("RIGHT_PAREN");
    expect(tokens[7].type).toBe("LEFT_BRACE");

    expect(tokens[8].type).toBe("KEYWORD_CONT");
    expect(tokens[9].type).toBe("IDENTIFIER");
    expect(tokens[10].type).toBe("EQUAL");
    expect(tokens[11].type).toBe("IDENTIFIER");
    expect(tokens[12].type).toBe("PLUS");
    expect(tokens[13].type).toBe("IDENTIFIER");

    expect(tokens[14].type).toBe("KEYWORD_KRLOUT");
    expect(tokens[15].type).toBe("LEFT_PAREN");
    expect(tokens[16].type).toBe("IDENTIFIER");
    expect(tokens[17].type).toBe("RIGHT_PAREN");

    expect(tokens[18].type).toBe("RIGHT_BRACE");
    expect(tokens[19].type).toBe("EOF");
});


test("recognizes keyword values correctly", () => {
    const source = "exp cont krlout";

    const lexer = new Lexer(source);
    const tokens = lexer.tokenizeAll();

    expect(tokens[0].type).toBe("KEYWORD_EXP");
    expect(tokens[0].value).toBe("exp");

    expect(tokens[1].type).toBe("KEYWORD_CONT");
    expect(tokens[1].value).toBe("cont");

    expect(tokens[2].type).toBe("KEYWORD_KRLOUT");
    expect(tokens[2].value).toBe("krlout");

    expect(tokens[3].type).toBe("EOF");
});


test("recognizes identifiers correctly", () => {
    const source = "add result my_value number1";

    const lexer = new Lexer(source);
    const tokens = lexer.tokenizeAll();

    expect(tokens[0].type).toBe("IDENTIFIER");
    expect(tokens[0].value).toBe("add");

    expect(tokens[1].type).toBe("IDENTIFIER");
    expect(tokens[1].value).toBe("result");

    expect(tokens[2].type).toBe("IDENTIFIER");
    expect(tokens[2].value).toBe("my_value");

    expect(tokens[3].type).toBe("IDENTIFIER");
    expect(tokens[3].value).toBe("number1");

    expect(tokens[4].type).toBe("EOF");
});


test("recognizes numbers and arithmetic operators", () => {
    const source = "10 + 20 - 5 * 2 / 1";

    const lexer = new Lexer(source);
    const tokens = lexer.tokenizeAll();

    expect(tokens[0].type).toBe("NUMBER");
    expect(tokens[0].value).toBe("10");

    expect(tokens[1].type).toBe("PLUS");

    expect(tokens[2].type).toBe("NUMBER");
    expect(tokens[2].value).toBe("20");

    expect(tokens[3].type).toBe("MINUS");

    expect(tokens[4].type).toBe("NUMBER");
    expect(tokens[4].value).toBe("5");

    expect(tokens[5].type).toBe("MULTIPLY");

    expect(tokens[6].type).toBe("NUMBER");
    expect(tokens[6].value).toBe("2");

    expect(tokens[7].type).toBe("DIVIDE");

    expect(tokens[8].type).toBe("NUMBER");
    expect(tokens[8].value).toBe("1");

    expect(tokens[9].type).toBe("EOF");
});


test("tokenizes variable assignment", () => {
    const source = "cont num = 10";

    const lexer = new Lexer(source);
    const tokens = lexer.tokenizeAll();

    expect(tokens[0].type).toBe("KEYWORD_CONT");
    expect(tokens[0].value).toBe("cont");

    expect(tokens[1].type).toBe("IDENTIFIER");
    expect(tokens[1].value).toBe("num");

    expect(tokens[2].type).toBe("EQUAL");
    expect(tokens[2].value).toBe("=");

    expect(tokens[3].type).toBe("NUMBER");
    expect(tokens[3].value).toBe("10");

    expect(tokens[4].type).toBe("EOF");
});