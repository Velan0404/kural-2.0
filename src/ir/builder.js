import { IR, instruction } from "./ir.js";

class IRBuilder {

    constructor() {
        this.instructions = [];
    }

    build(ast) {
        this.visit(ast);

        return this.instructions;
    }

    visit(node) {

        switch (node.type) {

            case "Program":
                this.visitProgram(node);
                break;

            case "FunctionDeclaration":
                this.visitFunction(node);
                break;

            case "VariableDeclaration":
                this.visitVariable(node);
                break;

            case "PrintStatement":
                this.visitPrint(node);
                break;

            case "BinaryExpression":
                this.visitBinary(node);
                break;

            case "CallExpression":
                this.visitCall(node);
                break;

            case "Identifier":
                this.visitIdentifier(node);
                break;

            case "NumberLiteral":
                this.visitNumber(node);
                break;

            default:
                throw new Error(
                    `Unknown AST node: ${node.type}`
                );
        }
    }

    // Program
    visitProgram(node) {

        for (const statement of node.body) {
            this.visit(statement);
        }

    }


    // Function
    visitFunction(node) {

        this.instructions.push(
            instruction(IR.FUNCTION, node.name)
        );

        for (const parameter of node.parameters) {

            this.instructions.push(
                instruction(IR.PARAM, parameter.name)
            );

        }

        for (const statement of node.body) {
            this.visit(statement);
        }

        this.instructions.push(
            instruction(IR.END_FUNCTION)
        );

    }


    // cont result = ...
    visitVariable(node) {

        this.visit(node.initializer);

        this.instructions.push(
            instruction(IR.STORE, node.name)
        );

    }


    // krlout(...)
    visitPrint(node) {

        this.visit(node.expression);

        this.instructions.push(
            instruction(IR.PRINT)
        );

    }


    // a + b
    visitBinary(node) {

        this.visit(node.left);

        this.visit(node.right);

        if (node.operator === "+") {
            this.instructions.push(
                instruction(IR.ADD)
            );
        }

        else if (node.operator === "-") {
            this.instructions.push(
                instruction(IR.SUB)
            );
        }

        else if (node.operator === "*") {
            this.instructions.push(
                instruction(IR.MUL)
            );
        }

        else if (node.operator === "/") {
            this.instructions.push(
                instruction(IR.DIV)
            );
        }

        else {
            throw new Error(
                `Unknown operator: ${node.operator}`
            );
        }

    }


    // add(10, 20)
    visitCall(node) {

        for (const argument of node.arguments) {
            this.visit(argument);
        }

        this.instructions.push(
            instruction(IR.CALL, {
                name: node.callee.name,
                argumentCount: node.arguments.length
            })
        );

    }


    // a
    visitIdentifier(node) {

        this.instructions.push(
            instruction(IR.LOAD, node.name)
        );

    }


    // 10
    visitNumber(node) {

        this.instructions.push(
            instruction(IR.CONST, node.value)
        );

    }

}


export default IRBuilder;