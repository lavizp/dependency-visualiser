#!/usr/bin/env node
const fs = require('fs');
const path = require('path');
function getInstalledDeps(basePath = './node_modules', depth = 0, maxDepth = 10) {
  if (depth > maxDepth) return [];
  
  try {
    const items = fs.readdirSync(basePath);
    const packages = [];
    
    for (const item of items) {
      if (item.startsWith('.')) continue;
      
      if (item.startsWith('@')) {
        const scopePath = path.join(basePath, item);
        const scopedPackages = fs.readdirSync(scopePath);
        
        for (const pkg of scopedPackages) {
          const fullName = `${item}/${pkg}`;
          const pkgPath = path.join(scopePath, pkg);
          packages.push(readPackage(fullName, pkgPath, depth));
        }
      } else {
        const pkgPath = path.join(basePath, item);
        packages.push(readPackage(item, pkgPath, depth));
      }
    }
    
    return packages.filter(Boolean);
  } catch (error) {
    return [];
  }
}

function readPackage(name, pkgPath, depth) {
  try {
    const packageJson = JSON.parse(
      fs.readFileSync(path.join(pkgPath, 'package.json'), 'utf-8')
    );
    
    const nestedModules = path.join(pkgPath, 'node_modules');
    const nestedDeps = fs.existsSync(nestedModules) 
      ? getInstalledDeps(nestedModules, depth + 1)
      : [];
    
    return {
      name,
      version: packageJson.version,
      dependencies: nestedDeps
    };
  } catch (error) {
    return null;
  }
}

function getCompleteTree() {
  const rootPkg = JSON.parse(fs.readFileSync('./package.json', 'utf-8'));
  const deps = {
    ...rootPkg.dependencies,
    ...rootPkg.devDependencies
  };
  
  return Object.keys(deps).map(name => {
    const pkgPath = path.join('./node_modules', name);
    return readPackage(name, pkgPath, 0);
  }).filter(Boolean);
}

function renderASCII(nodes, prefix = '') {
  let output = '';
  
  nodes.forEach((node, index) => {
    const isLast = index === nodes.length - 1;
    const connector = isLast ? '└── ' : '├── ';
    const extension = isLast ? '    ' : '│   ';
    
    output += prefix + connector + node.name + `@${node.version}\n`;
    
    if (node.dependencies.length > 0) {
      output += renderASCII(node.dependencies, prefix + extension);
    }
  });
  
  return output;
}

const tree = getCompleteTree();
console.log(renderASCII(tree));