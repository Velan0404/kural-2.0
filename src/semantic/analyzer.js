class SemanticError extends Error {
    constructor(message, node = null) {
        super(message);

        this.name = "SemanticError";

        if (node && node.line !== undefined) {
            this.line = node.line;
        }

        if (node && node.column !== undefined) {
            this.column = node.column;
        }
    }
}


class Scope {
    constructor(parent = null) {
        this.parent = parent;
        this.symbols = new Map();
    }

    declare(name, symbol) {
        if (this.symbols.has(name)) {
            return false;
        }

        this.symbols.set(name, symbol);

        return true;
    }

    hasLocal(name) {
        return this.symbols.has(name);
    }

    lookup(name) {
        if (this.symbols.has(name)) {
            return this.symbols.get(name);
        }

        if (this.parent) {
            return this.parent.lookup(name);
        }

        return null;
    }
}


class Analyzer {
    constructor(ast) {
        this.ast = ast;

        this.globalScope = new Scope();

        this.currentScope = this.globalScope;

        this.functions = new Map();
     
        this.errors = [];
    }

    // Public entry point

    analyze() {
        this.visitProgram(this.ast);

        if (this.errors.length > 0) {
            const message = this.errors
                .map(error => `Semantic Error: ${error.message}`)
                .join("\n");

            throw new SemanticError(message);
        }

        return this.ast;
    }
   
    visitProgram(node) {
        if (node.type !== "Program") {
            this.report(
                "Expected Program node at the root of the AST."
            );

            return;
        }
      
        for (const statement of node.body) {
            if (statement.type === "FunctionDeclaration") {
                this.registerFunction(statement);
            }
        }

        for (const statement of node.body) {
            this.visit(statement);
        }
    }

    // Function registration

    registerFunction(node) {
        const name = node.name;

        if (this.functions.has(name)) {
            this.report(
                `Function '${name}' is already declared.`
            );

            return;
        }

        const functionSymbol = {
            kind: "function",
            name: name,
            parameters: node.parameters,
            node: node
        };

        this.functions.set(name, functionSymbol);

        this.globalScope.declare(name, functionSymbol);
    }

    // AST visitor

    visit(node) {
        if (!node) {
            return;
        }

        switch (node.type) {
            case "Program":
                return this.visitProgram(node);

            case "FunctionDeclaration":
                return this.visitFunctionDeclaration(node);

            case "VariableDeclaration":
                return this.visitVariableDeclaration(node);

            case "PrintStatement":
                return this.visitPrintStatement(node);

            case "CallExpression":
                return this.visitCallExpression(node);

            case "BinaryExpression":
                return this.visitBinaryExpression(node);

            case "Identifier":
                return this.visitIdentifier(node);

            case "NumberLiteral":
                return this.visitNumberLiteral(node);

            default:
                this.report(
                    `Unknown AST node type '${node.type}'.`
                );
        }
    }

    // Function declaration
   
    visitFunctionDeclaration(node) {
        const previousScope = this.currentScope;

        this.currentScope = new Scope(
            this.globalScope
        );

        
        for (const parameter of node.parameters) {
            const name = parameter.name;

            const symbol = {
                kind: "parameter",
                name: name,
                node: parameter
            };

            if (!this.currentScope.declare(name, symbol)) {
                this.report(
                    `Parameter '${name}' is already declared in function '${node.name}'.`
                );
            }
        }

            for (const statement of node.body) {
            this.visit(statement);
            }

        this.currentScope = previousScope;
    }

    // Variable declaration
    visitVariableDeclaration(node) {
        const name = node.name;

            if (this.currentScope.hasLocal(name)) {
            this.report(
                `Variable '${name}' is already declared in this scope.`
            );

            return;
        }

            this.visit(node.initializer);

        const symbol = {
            kind: "variable",
            name: name,
            node: node
        };

        this.currentScope.declare(name, symbol);
    }


    // Print statement
    
    visitPrintStatement(node) {
        this.visit(node.expression);
    }

    // Binary expression
    
    visitBinaryExpression(node) {
        this.visit(node.left);

        this.visit(node.right);
    }

    // Identifier

    visitIdentifier(node) {
        const name = node.name;

        const symbol = this.currentScope.lookup(name);

        if (!symbol) {
            this.report(
                `Variable '${name}' is not defined.`
            );

            return null;
        }

        return symbol;
    }


    // Number
    visitNumberLiteral(node) {
        return;
    }

    // Function call

    visitCallExpression(node) {
        
        if (node.callee.type !== "Identifier") {
            this.report(
                "Function call target must be an identifier."
            );

            return;
        }

        const functionName = node.callee.name;

        const functionSymbol =
            this.functions.get(functionName);

        // Function doesn't exist.
        
        if (!functionSymbol) {
            this.report(
                `Function '${functionName}' is not defined.`
            );
        } else {
            
            //Check argument count.
            const expected =
                functionSymbol.parameters.length;

            const actual =
                node.arguments.length;

            if (expected !== actual) {
                this.report(
                    `Function '${functionName}' expects ${expected} argument(s), but ${actual} were provided.`
                );
            }
        }

        // Analyze every argument.
        for (const argument of node.arguments) {
            this.visit(argument);
        }
    }

    // Error handling

    report(message) {
        this.errors.push({
            message: message
        });
    }
}


export {
    Analyzer,
    Scope,
    SemanticError
};

export default Analyzer;