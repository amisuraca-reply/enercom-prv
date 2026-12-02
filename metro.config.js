const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// Keep the Functions backend out of the app bundle (only type imports cross the boundary)
config.resolver.blockList = [/[\\/]api[\\/](node_modules|dist)[\\/].*/];

module.exports = config;
