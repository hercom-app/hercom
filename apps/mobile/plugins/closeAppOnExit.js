const { withMainActivity } = require("@expo/config-plugins");

const KOTLIN_OVERRIDE = `
  /**
   * BackHandler.exitApp() termina aquí. Desde Android 12 el atrás de la
   * actividad raíz solo manda la tarea al fondo. Esto cierra Hercom.
   */
  override fun invokeDefaultOnBackPressed() {
    if (isTaskRoot) {
      finishAndRemoveTask()
    } else {
      super.invokeDefaultOnBackPressed()
    }
  }
`;

const JAVA_OVERRIDE = `
  /**
   * BackHandler.exitApp() termina aquí. Desde Android 12 el atrás de la
   * actividad raíz solo manda la tarea al fondo. Esto cierra Hercom.
   */
  @Override
  public void invokeDefaultOnBackPressed() {
    if (isTaskRoot()) {
      finishAndRemoveTask();
    } else {
      super.invokeDefaultOnBackPressed();
    }
  }
`;

function replaceMethod(contents, signature) {
  let start = contents.indexOf(signature);
  if (start === -1) {
    return null;
  }
  const before = contents.slice(0, start);
  const annotation = before.match(/@Override\s*$/);
  if (annotation !== null) {
    start -= annotation[0].length;
  }
  const open = contents.indexOf("{", start);
  if (open === -1) {
    return null;
  }
  let depth = 0;
  for (let index = open; index < contents.length; index += 1) {
    const char = contents[index];
    if (char === "{") {
      depth += 1;
    } else if (char === "}") {
      depth -= 1;
      if (depth === 0) {
        return { start, end: index + 1 };
      }
    }
  }
  return null;
}

function patchMainActivity(contents, language) {
  if (contents.includes("finishAndRemoveTask(")) {
    return contents;
  }
  const java = language === "java";
  const override = java ? JAVA_OVERRIDE.trim() : KOTLIN_OVERRIDE.trim();
  const existing = replaceMethod(
    contents,
    java
      ? "public void invokeDefaultOnBackPressed()"
      : "override fun invokeDefaultOnBackPressed()",
  );
  if (existing !== null) {
    return `${contents.slice(0, existing.start)}${override}${contents.slice(existing.end)}`;
  }
  if (java) {
    return contents.replace(
      "public class MainActivity extends ReactActivity {",
      `public class MainActivity extends ReactActivity {${JAVA_OVERRIDE}`,
    );
  }
  return contents.replace(
    "class MainActivity : ReactActivity() {",
    `class MainActivity : ReactActivity() {${KOTLIN_OVERRIDE}`,
  );
}

function withCloseAppOnExit(config) {
  return withMainActivity(config, (config) => {
    config.modResults.contents = patchMainActivity(
      config.modResults.contents,
      config.modResults.language,
    );
    return config;
  });
}

module.exports = withCloseAppOnExit;
module.exports.patchMainActivity = patchMainActivity;
