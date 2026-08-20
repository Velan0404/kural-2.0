import IRBuilder from "../../src/ir/builder.js";

describe("IR Builder", () => {

    test("builds IR from Kural AST", () => {

        const ast = {
            type: "Program",
            body: [
                {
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
                },
                {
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
                }
            ]
        };

        const builder = new IRBuilder();
        const ir = builder.build(ast);

        console.log("\n========== IR ==========");
        console.log(JSON.stringify(ir, null, 2));

        // Basic checks
        expect(ir.length).toBeGreaterThan(0);

        // Function
        expect(ir[0]).toEqual({
            op: "FUNCTION",
            value: "add"
        });

        // Parameters
        expect(ir).toContainEqual({
            op: "PARAM",
            value: "a"
        });

        expect(ir).toContainEqual({
            op: "PARAM",
            value: "b"
        });

        // Addition
        expect(ir).toContainEqual({
            op: "ADD",
            value: null
        });

        // Variable
        expect(ir).toContainEqual({
            op: "STORE",
            value: "result"
        });

        // Print
        expect(ir).toContainEqual({
            op: "PRINT",
            value: null
        });

        // Function end
        expect(ir).toContainEqual({
            op: "END_FUNCTION",
            value: null
        });

        // Function call arguments
        expect(ir).toContainEqual({
            op: "CONST",
            value: 10
        });

        expect(ir).toContainEqual({
            op: "CONST",
            value: 20
        });

        // Function call
        expect(ir).toContainEqual({
            op: "CALL",
            value: {
                name: "add",
                argumentCount: 2
            }
        });
    });

});