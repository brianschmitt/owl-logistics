const fs = require('fs');
const path = require('path');

const filePath = path.resolve(
  __dirname,
  '..',
  'node_modules',
  'react-native-gifted-chat',
  'src',
  'GiftedChat',
  'index.tsx'
);

if (!fs.existsSync(filePath)) {
  console.log('[patch] react-native-gifted-chat not found, skipping');
  process.exit(0);
}

let content = fs.readFileSync(filePath, 'utf-8');
let patched = false;

// 1. Remove KeyboardProvider from import
const importBefore = `import { KeyboardAvoidingView, KeyboardProvider } from 'react-native-keyboard-controller'`;
const importAfter = `import { KeyboardAvoidingView } from 'react-native-keyboard-controller'`;

if (content.includes(importBefore)) {
  content = content.replace(importBefore, importAfter);
  patched = true;
}

// 2. Remove KeyboardProvider wrapper (handle varying whitespace)
const wrapperRegex = /<KeyboardProvider\s[^>]*>\s*<GiftedChat<TMessage>\s*\{\.\.\.rest\}\s*\/>\s*<\/KeyboardProvider>/s;
const wrapperReplacement = `<GiftedChat<TMessage> {...rest} />`;

if (wrapperRegex.test(content)) {
  content = content.replace(wrapperRegex, wrapperReplacement);
  patched = true;
}

if (patched) {
  fs.writeFileSync(filePath, content);
  console.log('[patch] Removed KeyboardProvider from react-native-gifted-chat');
} else if (content.includes('KeyboardProvider')) {
  console.log('[patch] KeyboardProvider found but pattern differs — manual patch needed');
  console.log('[patch] Search for "KeyboardProvider" in:', filePath);
} else {
  console.log('[patch] Already patched or KeyboardProvider not present');
}
