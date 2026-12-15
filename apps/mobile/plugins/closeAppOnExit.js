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

function patchMainActivity(contents, language) {
  if (contents.includes("finishAndRemoveTask(")) {
    return contents;
  }
  const override = language === "java" ? JAVA_OVERRIDE : KOTLIN_OVERRIDE;
  if (language === "java") {
    return contents.replace(
      "public class MainActivity extends ReactActivity {",
      `public class MainActivity extends ReactActivity {${override}`,
    );
  }
  return contents.replace(
    "class MainActivity : ReactActivity() {",
    `class MainActivity : ReactActivity() {${override}`,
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
