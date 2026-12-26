const { getSentryExpoConfig } = require("@sentry/react-native/metro");
const { withNativeWind } = require("nativewind/metro");
const path = require("path");

const projectRoot = __dirname;
const workspaceRoot = path.resolve(projectRoot, "../..");

// getSentryExpoConfig incluye debug IDs vía Expo plugins; no usar withSentryConfig encima
// (rompe export:embed con NativeWind — issue getsentry/sentry-react-native#5315).
const config = getSentryExpoConfig(projectRoot);

config.watchFolders = [...(config.watchFolders ?? []), workspaceRoot];
config.resolver.nodeModulesPaths = [
  path.resolve(projectRoot, "node_modules"),
  path.resolve(workspaceRoot, "node_modules"),
];
// Monorepo: evita que Metro resuelva React 18 de landing-page. expo-doctor lo marca;
// mantenerlo hasta que el resto del workspace no arrastre otra versión de React.
config.resolver.disableHierarchicalLookup = true;

function resolvePackage(name) {
  return path.dirname(
    require.resolve(`${name}/package.json`, {
      paths: [projectRoot, workspaceRoot],
    }),
  );
}

config.resolver.extraNodeModules = {
  ...(config.resolver.extraNodeModules ?? {}),
  react: resolvePackage("react"),
  "react-native": resolvePackage("react-native"),
  "@expo-google-fonts/plus-jakarta-sans": resolvePackage(
    "@expo-google-fonts/plus-jakarta-sans",
  ),
};

module.exports = withNativeWind(config, { input: "./global.css" });