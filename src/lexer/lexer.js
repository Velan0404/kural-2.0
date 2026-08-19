import Token from "./token.js";
import { TOKEN_TYPES, keywords } from "./tokenTypes.js";

class Lexer {
    constructor(source) {
        this.source = source;
        this.position = 0;
        this.line = 1;
        this.column = 1;
        this.tokens = [];

        this.rules = [
            {
                type: TOKEN_TYPES.IDENTIFIER,
                regex: /[A-Za-z_][A-Za-z0-9_]*/y
            },
            {
                type: TOKEN_TYPES.NUMBER,
                regex: /[0-9]+(?:\.[0-9]+)?/y
            },
            {
                type: TOKEN_TYPES.PLUS,
                regex: /\+/y
            },
            {
                type: TOKEN_TYPES.MINUS,
                regex: /-/y
            },
            {
                type: TOKEN_TYPES.MULTIPLY,
                regex: /\*/y
            },
            {
                type: TOKEN_TYPES.DIVIDE,
                regex: /\//y
            },
            {
                type: TOKEN_TYPES.EQUAL,
                regex: /=/y
            },
            {
                type: TOKEN_TYPES.LEFT_BRACE,
                regex: /\{/y
            },
            {
                type: TOKEN_TYPES.RIGHT_BRACE,
                regex: /\}/y
            },
            {
                type: TOKEN_TYPES.LEFT_PAREN,
                regex: /\(/y
            },
            {
                type: TOKEN_TYPES.RIGHT_PAREN,
                regex: /\)/y
            },
            {
                type: TOKEN_TYPES.COMMA,
                regex: /,/y
            },
            {
                type: "WHITESPACE",
                regex: /[ \t]+/y
            },
            {
                type: "NEWLINE",
                regex: /\r?\n/y
            }
        ];
    }

    advance() {
        if (this.position >= this.source.length) {
            return new Token(
                TOKEN_TYPES.EOF,
                null,
                this.line,
                this.column
            );
        }

        for (const rule of this.rules) {
            rule.regex.lastIndex = this.position;

            const match = rule.regex.exec(this.source);

            if (!match) {
                continue;
            }

            const tokenValue = match[0];

            const tokenLine = this.line;
            const tokenColumn = this.column;

            this.position += tokenValue.length;

            // it Handle newline
            if (rule.type === "NEWLINE") {
                this.line += 1;
                this.column = 1;

                return this.advance();
            }

            // it Handle spaces and tabs
            if (rule.type === "WHITESPACE") {
                this.column += tokenValue.length;

                return this.advance();
            }

            // it Handle identifiers and keywords
            if (rule.type === TOKEN_TYPES.IDENTIFIER) {
                const keywordType = keywords[tokenValue];

                if (keywordType) {
                    this.column += tokenValue.length;

                    return new Token(
                        keywordType,
                        tokenValue,
                        tokenLine,
                        tokenColumn
                    );
                }
            }

            this.column += tokenValue.length;

            return new Token(
                rule.type,
                tokenValue,
                tokenLine,
                tokenColumn
            );
        }

        throw new SyntaxError(
            `Unexpected character "${this.source[this.position]}" at line ${this.line}, column ${this.column}`
        );
    }

    tokenizeAll() {
        const tokens = [];

        let token;

        do {
            token = this.advance();
            tokens.push(token);
        } while (token.type !== TOKEN_TYPES.EOF);

        return tokens;
    }
}

export default Lexer;