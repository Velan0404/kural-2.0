const IR = {
    CONST: "CONST",
    LOAD: "LOAD",
    STORE: "STORE",

    ADD: "ADD",
    SUB: "SUB",
    MUL: "MUL",
    DIV: "DIV",

    CALL: "CALL",
    PRINT: "PRINT",

    FUNCTION: "FUNCTION",
    PARAM: "PARAM",
    END_FUNCTION: "END_FUNCTION"
};


function instruction(op, value = null) {
    return {
        op: op,
        value: value
    };
}


export {
    IR,
    instruction
};