import {
    createProgram,
    createFunctionDeclaration,
    createVariableDeclaration,
    createPrintStatement,
    createCallExpression,
    createBinaryExpression,
    createIdentifier,
    createNumberLiteral
} from "./ast.js";

import { TOKEN_TYPES } from "../lexer/tokenTypes.js";

class Parser {
    constructor(tokens) {
        this.tokens = tokens;
        this.position = 0;
    }

    // Basic token navigation

    current() {
        return this.tokens[this.position];
    }

    advance() {
        if (this.position < this.tokens.length - 1) {
            this.position++;
        }

        return this.current();
    }

    check(type) {
        return this.current().type === type;
    }

    match(type) {
        if (this.check(type)) {
            const token = this.current();
            this.advance();
            return token;
        }

        return null;
    }

    expect(type) {
        const token = this.current();

        if (!this.check(type)) {
            throw new SyntaxError(
                `Expected ${type}, but found ${token.type} "${token.value}" ` +
                `at line ${token.line}, column ${token.column}`
            );
        }

        this.advance();

        return token;
    }

    // Program

    parseProgram() {
        const body = [];

        while (!this.check(TOKEN_TYPES.EOF)) {
            body.push(this.parseStatement());
        }

        return createProgram(body);
    }

    // Statements

    parseStatement() {
        if (this.check(TOKEN_TYPES.KEYWORD_EXP)) {
            return this.parseFunctionDeclaration();
        }

        if (this.check(TOKEN_TYPES.KEYWORD_CONT)) {
            return this.parseVariableDeclaration();
        }

        if (this.check(TOKEN_TYPES.KEYWORD_KRLOUT)) {
            return this.parsePrintStatement();
        }

        return this.parseExpression();
    }

    // Function declaration
   
    parseFunctionDeclaration() {
        this.expect(TOKEN_TYPES.KEYWORD_EXP);

        const nameToken = this.expect(TOKEN_TYPES.IDENTIFIER);

        this.expect(TOKEN_TYPES.LEFT_PAREN);

        const parameters = this.parseParameters();

        this.expect(TOKEN_TYPES.RIGHT_PAREN);

        this.expect(TOKEN_TYPES.LEFT_BRACE);

        const body = this.parseBlock();

        this.expect(TOKEN_TYPES.RIGHT_BRACE);

        return createFunctionDeclaration(
            nameToken.value,
            parameters,
            body
        );
    }

    // Parameters
    
    parseParameters() {
        const parameters = [];

        if (this.check(TOKEN_TYPES.RIGHT_PAREN)) {
            return parameters;
        }

        while (true) {
            const parameterToken = this.expect(
                TOKEN_TYPES.IDENTIFIER
            );

            parameters.push(
                createIdentifier(parameterToken.value)
            );

            if (!this.match(TOKEN_TYPES.COMMA)) {
                break;
            }
        }

        return parameters;
    }

    // Block
    
    parseBlock() {
        const statements = [];

        while (
            !this.check(TOKEN_TYPES.RIGHT_BRACE) &&
            !this.check(TOKEN_TYPES.EOF)
        ) {
            statements.push(this.parseStatement());
        }

        return statements;
    }

    // Variable declaration

    parseVariableDeclaration() {
        this.expect(TOKEN_TYPES.KEYWORD_CONT);

        const nameToken = this.expect(
            TOKEN_TYPES.IDENTIFIER
        );

        this.expect(TOKEN_TYPES.EQUAL);

        const initializer = this.parseExpression();

        return createVariableDeclaration(
            nameToken.value,
            initializer
        );
    }

    // Print statement
    
    parsePrintStatement() {
        this.expect(TOKEN_TYPES.KEYWORD_KRLOUT);

        this.expect(TOKEN_TYPES.LEFT_PAREN);

        const expression = this.parseExpression();

        this.expect(TOKEN_TYPES.RIGHT_PAREN);

        return createPrintStatement(expression);
    }

    // Expressions

    parseExpression() {
        return this.parseAddition();
    }

    // + and -

    parseAddition() {
        let left = this.parseMultiplication();

        while (
            this.check(TOKEN_TYPES.PLUS) ||
            this.check(TOKEN_TYPES.MINUS)
        ) {
            const operatorToken = this.current();

            this.advance();

            const right = this.parseMultiplication();

            left = createBinaryExpression(
                left,
                operatorToken.value,
                right
            );
        }

        return left;
    }

    // * and /
   
    parseMultiplication() {
        let left = this.parsePrimary();

        while (
            this.check(TOKEN_TYPES.MULTIPLY) ||
            this.check(TOKEN_TYPES.DIVIDE)
        ) {
            const operatorToken = this.current();

            this.advance();

            const right = this.parsePrimary();

            left = createBinaryExpression(
                left,
                operatorToken.value,
                right
            );
        }

        return left;
    }

    // Primary expressions
  
    parsePrimary() {
        // Number
        if (this.check(TOKEN_TYPES.NUMBER)) {
            const token = this.current();

            this.advance();

            return createNumberLiteral(
                Number(token.value)
            );
        }

        // Identifier
        if (this.check(TOKEN_TYPES.IDENTIFIER)) {
            return this.parseIdentifierOrCall();
        }

        // Parenthesized expression
        if (this.match(TOKEN_TYPES.LEFT_PAREN)) {
            const expression = this.parseExpression();

            this.expect(TOKEN_TYPES.RIGHT_PAREN);

            return expression;
        }

        const token = this.current();

        throw new SyntaxError(
            `Unexpected token ${token.type} "${token.value}" ` +
            `at line ${token.line}, column ${token.column}`
        );
    }

    // Identifier or function call

    parseIdentifierOrCall() {
        const identifierToken = this.expect(
            TOKEN_TYPES.IDENTIFIER
        );

        const identifier = createIdentifier(
            identifierToken.value
        );

        // Normal identifier
        if (!this.check(TOKEN_TYPES.LEFT_PAREN)) {
            return identifier;
        }

        // Function call
        this.expect(TOKEN_TYPES.LEFT_PAREN);

        const argumentsList = this.parseArguments();

        this.expect(TOKEN_TYPES.RIGHT_PAREN);

        return createCallExpression(
            identifier,
            argumentsList
        );
    }

    // Function arguments

    parseArguments() {
        const argumentsList = [];

        if (this.check(TOKEN_TYPES.RIGHT_PAREN)) {
            return argumentsList;
        }

        while (true) {
            argumentsList.push(
                this.parseExpression()
            );

            if (!this.match(TOKEN_TYPES.COMMA)) {
                break;
            }
        }

        return argumentsList;
    }
}

export default Parser;