const { createDefaultPreset } = require("ts-jest");

const tsJestTransformCfg = createDefaultPreset().transform;

/** @type {import("jest").Config} **/
module.exports = {
  testEnvironment: "node",
  transform: {
    ...tsJestTransformCfg,
  },
  // 忽略 dist 目录，避免编译产物污染测试
  testPathIgnorePatterns: [
    "/node_modules/",
    "/dist/"
  ],
  // 只匹配 src 目录下的测试文件
  testMatch: [
    "**/src/**/__tests__/**/*.test.ts"
  ],
};
