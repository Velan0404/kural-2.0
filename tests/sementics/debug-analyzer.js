import fs from "fs";

import Lexer from "../../src/lexer/lexer.js";
import Parser from "../../src/parser/parser.js";
import Analyzer from "../../src/semantic/analyzer.js";


const source = fs.readFileSync(
    "examples/add.krl",
    "utf8"
);

console.log("========== SOURCE ==========");
console.log(source);


console.log("\n========== LEXER ==========");

const lexer = new Lexer(source);
const tokens = lexer.tokenizeAll();

console.log(tokens);


console.log("\n========== PARSER ==========");

const parser = new Parser(tokens);
const ast = parser.parseProgram();

console.log(
    JSON.stringify(ast, null, 2)
);


console.log("\n========== SEMANTIC ANALYSIS ==========");

const analyzer = new Analyzer(ast);

try {
    analyzer.analyze();

    console.log("✅ Semantic analysis successful!");
    console.log("✅ Kural program is semantically valid.");

} catch (error) {

    console.error("❌ Semantic analysis failed!");
    console.error(error.message);
}