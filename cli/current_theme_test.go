package cli

import (
	"encoding/json"
	"io"
	"os"
	"path/filepath"
	"testing"
)

func TestCurrentThemeReadsKaizianState(t *testing.T) {
	home := t.TempDir()
	t.Setenv("HOME", home)
	t.Setenv("XDG_CONFIG_HOME", "")
	current := filepath.Join(home, ".local", "state", "kaizian", "current")
	if err := os.MkdirAll(filepath.Join(current, "theme"), 0o755); err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(filepath.Join(current, "theme", "colors.toml"), []byte("background = \"#282828\"\nforeground = \"#ebdbb2\"\n"), 0o644); err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(filepath.Join(current, "theme.name"), []byte("gruvbox\n"), 0o644); err != nil {
		t.Fatal(err)
	}
	// Aether's own output folder holds an older theme; Kaizian's wins.
	own := filepath.Join(home, ".config", "aether", "theme")
	if err := os.MkdirAll(own, 0o755); err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(filepath.Join(own, "colors.toml"), []byte("background = \"#000000\"\n"), 0o644); err != nil {
		t.Fatal(err)
	}

	r, w, err := os.Pipe()
	if err != nil {
		t.Fatal(err)
	}
	stdout := os.Stdout
	os.Stdout = w
	code := runCurrentTheme([]string{"--json"})
	os.Stdout = stdout
	w.Close()
	out, _ := io.ReadAll(r)
	if code != 0 {
		t.Fatalf("runCurrentTheme exit %d: %s", code, out)
	}
	var got struct {
		Name       string `json:"name"`
		Background string `json:"background"`
	}
	if err := json.Unmarshal(out, &got); err != nil {
		t.Fatalf("output %q: %v", out, err)
	}
	if got.Name != "gruvbox" || got.Background != "#282828" {
		t.Fatalf("current theme = %+v, want gruvbox with #282828", got)
	}
}
