// playwright-core 1.64.1, lib/coreBundle.js, lines 34863-34885
      }
      async _validateHostRequirements(sdkLanguage, browserDirectory, linuxLddDirectories, dlOpenLibraries, windowsExeAndDllDirectories) {
        if (import_os8.default.platform() === "linux")
          return await validateDependenciesLinux(sdkLanguage, linuxLddDirectories.map((d) => import_path19.default.join(browserDirectory, d)), dlOpenLibraries);
        if (import_os8.default.platform() === "win32" && import_os8.default.arch() === "x64")
          return await validateDependenciesWindows(sdkLanguage, windowsExeAndDllDirectories.map((d) => import_path19.default.join(browserDirectory, d)));
      }
      async installDeps(executablesToInstallDeps, dryRun) {
        const executables = this._dedupe(executablesToInstallDeps);
        const targets = /* @__PURE__ */ new Set();
        for (const executable of executables) {
          if (executable._dependencyGroup)
            targets.add(executable._dependencyGroup);
        }
        targets.add("tools");
        if (import_os8.default.platform() === "win32")
          return await installDependenciesWindows(targets, dryRun);
        if (import_os8.default.platform() === "linux")
          return await installDependenciesLinux(targets, dryRun);
      }
      async install(executablesToInstall, options) {
        const executables = this._dedupe(executablesToInstall);
        await import_fs18.default.promises.mkdir(registryDirectory, { recursive: true });

// lines 34971-34999
      async validateHostRequirementsForExecutablesIfNeeded(executables, sdkLanguage) {
        if (getAsBooleanFromENV("PLAYWRIGHT_SKIP_VALIDATE_HOST_REQUIREMENTS")) {
          process.stderr.write("Skipping host requirements validation logic because `PLAYWRIGHT_SKIP_VALIDATE_HOST_REQUIREMENTS` env variable is set.\n");
          return;
        }
        for (const executable of executables)
          await this._validateHostRequirementsForExecutableIfNeeded(executable, sdkLanguage);
      }
      async _validateHostRequirementsForExecutableIfNeeded(executable, sdkLanguage) {
        const kMaximumReValidationPeriod = 30 * 24 * 60 * 60 * 1e3;
        if (!executable.directory)
          return;
        const markerFile = import_path19.default.join(executable.directory, "DEPENDENCIES_VALIDATED");
        if (await import_fs18.default.promises.stat(markerFile).then((stat) => Date.now() - stat.mtime.getTime() < kMaximumReValidationPeriod).catch(() => false))
          return;
        debugLogger.log("install", `validating host requirements for "${executable.name}"`);
        try {
          await executable._validateHostRequirements(sdkLanguage);
          debugLogger.log("install", `validation passed for ${executable.name}`);
        } catch (error) {
          debugLogger.log("install", `validation failed for ${executable.name}`);
          throw error;
        }
        await import_fs18.default.promises.writeFile(markerFile, "").catch(() => {
        });
      }
      _downloadURLs(descriptor) {
        const paths = DOWNLOAD_PATHS[descriptor.name];
        const downloadPathTemplate = paths[hostPlatform] || paths["<unknown>"];
