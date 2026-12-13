package theme

import (
	"os"
	"path/filepath"
	"testing"
	"time"
)

func TestCandidatePathsPrefersKaizianStateTheme(t *testing.T) {
	home := t.TempDir()
	t.Setenv("HOME", home)

	paths := candidatePaths()
	if len(paths) < 2 {
		t.Fatalf("candidatePaths() returned %d paths, want at least 2", len(paths))
	}

	wantState := filepath.Join(home, ".local", "state", "kaizian", "current", "theme", "colors.toml")
	if paths[0] != wantState {
		t.Fatalf("candidatePaths()[0] = %q, want %q", paths[0], wantState)
	}

	wantLegacy := filepath.Join(home, ".config", "kaizian", "current", "theme", "colors.toml")
	if paths[1] != wantLegacy {
		t.Fatalf("candidatePaths()[1] = %q, want %q", paths[1], wantLegacy)
	}
}

func TestWatcherFollowsKaizianThemeName(t *testing.T) {
	home := t.TempDir()
	t.Setenv("HOME", home)
	current := filepath.Join(home, ".local", "state", "kaizian", "current")
	write := func(path, data string) {
		t.Helper()
		if err := os.MkdirAll(filepath.Dir(path), 0o755); err != nil {
			t.Fatal(err)
		}
		if err := os.WriteFile(path, []byte(data), 0o644); err != nil {
			t.Fatal(err)
		}
	}
	colors := filepath.Join(current, "theme", "colors.toml")
	write(colors, "background = \"#1a1b26\"\n")
	write(filepath.Join(current, "theme.name"), "tokyo-night\n")
	stamp := time.Now().Add(-time.Hour)
	if err := os.Chtimes(colors, stamp, stamp); err != nil {
		t.Fatal(err)
	}

	w := NewThemeWatcher()
	w.lastName = "tokyo-night"
	if _, changed, _, _ := w.check(); !changed {
		t.Fatal("first check should report the colors file")
	}
	if _, changed, _, nameChanged := w.check(); changed || nameChanged {
		t.Fatal("nothing changed, but the watcher reported a change")
	}

	// A switch to a theme whose colors.toml keeps an older mtime (copied with
	// its times) is still seen, by its name.
	write(colors, "background = \"#282828\"\n")
	older := stamp.Add(-time.Hour)
	if err := os.Chtimes(colors, older, older); err != nil {
		t.Fatal(err)
	}
	write(filepath.Join(current, "theme.name"), "gruvbox\n")
	path, changed, name, nameChanged := w.check()
	if !changed || !nameChanged || name != "gruvbox" || path != colors {
		t.Fatalf("check() = %q, %v, %q, %v; want the colors and the name gruvbox", path, changed, name, nameChanged)
	}
}
