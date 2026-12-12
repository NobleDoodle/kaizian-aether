package theme

import (
	"os"
	"path/filepath"
	"runtime"
	"testing"
)

func TestIsKaizianInstalledRequiresPublicCLI(t *testing.T) {
	if runtime.GOOS != "linux" {
		t.Skip("Kaizian is only supported on Linux")
	}

	binDir := t.TempDir()
	t.Setenv("PATH", binDir)
	writeExecutable(t, filepath.Join(binDir, "kaizian-theme-set"))

	if IsKaizianInstalled() {
		t.Fatal("IsKaizianInstalled() = true with only an internal command")
	}

	writeExecutable(t, filepath.Join(binDir, "kaizian"))
	if !IsKaizianInstalled() {
		t.Fatal("IsKaizianInstalled() = false with public CLI")
	}
}

func writeExecutable(t *testing.T, path string) {
	t.Helper()
	if err := os.WriteFile(path, []byte("#!/bin/sh\n"), 0o755); err != nil {
		t.Fatal(err)
	}
}
