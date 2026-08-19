function createProgram(body) {
    return {
        type: "Program",
        body: body
    };
}

function createFunctionDeclaration(name, parameters, body) {
    return {
        type: "FunctionDeclaration",
        name: name,
        parameters: parameters,
        body: body
    };
}

function createVariableDeclaration(name, initializer) {
    return {
        type: "VariableDeclaration",
        name: name,
        initializer: initializer
    };
}

function createPrintStatement(expression) {
    return {
        type: "PrintStatement",
        expression: expression
    };
}

function createCallExpression(callee, argumentsList) {
    return {
        type: "CallExpression",
        callee: callee,
        arguments: argumentsList
    };
}

function createBinaryExpression(left, operator, right) {
    return {
        type: "BinaryExpression",
        left: left,
        operator: operator,
        right: right
    };
}

function createIdentifier(name) {
    return {
        type: "Identifier",
        name: name
    };
}

function createNumberLiteral(value) {
    return {
        type: "NumberLiteral",
        value: value
    };
}

export {
    createProgram,
    createFunctionDeclaration,
    createVariableDeclaration,
    createPrintStatement,
    createCallExpression,
    createBinaryExpression,
    createIdentifier,
    createNumberLiteral
};

