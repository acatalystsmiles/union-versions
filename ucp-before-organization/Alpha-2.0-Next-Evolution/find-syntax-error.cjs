const fs = require('fs');

// Read the extracted JavaScript file
const jsContent = fs.readFileSync('temp-extracted-js.js', 'utf8');

// Remove the script tags and get pure JavaScript
const startMarker = '<script>';
const endMarker = '</script>';
const startIndex = jsContent.indexOf(startMarker) + startMarker.length;
const endIndex = jsContent.indexOf(endMarker);
const pureJS = jsContent.substring(startIndex, endIndex).trim();

console.log('Total JavaScript length:', pureJS.length);

// Try to parse the JavaScript in chunks to find where the error occurs
const lines = pureJS.split('\n');
let accumulatedCode = '';
let errorLine = -1;

for (let i = 0; i < lines.length; i++) {
    accumulatedCode += lines[i] + '\n';
    
    try {
        // Try to parse the code so far
        new Function(accumulatedCode);
    } catch (error) {
        if (error.message.includes('Unexpected token')) {
            console.log(`Syntax error found at line ${i + 1}:`);
            console.log(`Line: ${lines[i]}`);
            console.log(`Error: ${error.message}`);
            
            // Show context around the error
            console.log('\nContext (5 lines before and after):');
            for (let j = Math.max(0, i - 5); j <= Math.min(lines.length - 1, i + 5); j++) {
                const marker = j === i ? '>>> ' : '    ';
                console.log(`${marker}${j + 1}: ${lines[j]}`);
            }
            
            errorLine = i + 1;
            break;
        }
    }
    
    // Progress indicator for large files
    if (i % 100 === 0) {
        console.log(`Checked ${i} lines...`);
    }
}

if (errorLine === -1) {
    console.log('No syntax errors found in individual parsing.');
    
    // Try to evaluate the whole thing
    try {
        new Function(pureJS);
        console.log('Entire JavaScript block is syntactically valid.');
    } catch (error) {
        console.log('Error when parsing entire block:', error.message);
        
        // Try to find patterns that might cause issues
        const suspiciousPatterns = [
            /} else(?!\s*(if|\{))/g,  // else without proper continuation
            /if\s*\([^)]*\)\s*(?![\s\{])/g,  // if without proper body
            /`[^`]*$/gm,  // Unclosed template literals
            /function\s+\w+\s*\([^)]*\)\s*(?![\s\{])/g  // function without body
        ];
        
        suspiciousPatterns.forEach((pattern, index) => {
            const matches = pureJS.match(pattern);
            if (matches) {
                console.log(`\nSuspicious pattern ${index + 1} found:`, matches);
            }
        });
    }
}