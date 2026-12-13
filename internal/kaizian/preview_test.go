package kaizian

import (
	"os"
	"path/filepath"
	"strings"
	"testing"
)

// fakePreviewCommand stands in for `kaizian theme preview`: it writes the
// picture where Kaizian's command does, or fails when asked to.
func fakePreviewCommand(t *testing.T, fail bool) {
	t.Helper()
	script := filepath.Join(t.TempDir(), "kaizian-theme-preview")
	body := "#!/bin/sh\nprintf png > \"$HOME/.config/kaizian/themes/$1/preview.png\"\n"
	if fail {
		body = "#!/bin/sh\necho 'cp: cannot open /etc/skel/x for reading: Permission denied' >&2\necho 'kaizian-theme-preview: another picture is being taken' >&2\nexit 1\n"
	}
	if err := os.WriteFile(script, []byte(body), 0o755); err != nil {
		t.Fatal(err)
	}
	saved := previewCommand
	previewCommand = []string{script}
	t.Cleanup(func() { previewCommand = saved })
}

func TestMakePreviewWritesTheUsersThemePicture(t *testing.T) {
	home := t.TempDir()
	t.Setenv("HOME", home)
	themeDir := filepath.Join(home, ".config", "kaizian", "themes", "rohan")
	if err := os.MkdirAll(themeDir, 0o755); err != nil {
		t.Fatal(err)
	}
	fakePreviewCommand(t, false)
	picture, err := MakePreview("rohan")
	if err != nil {
		t.Fatal(err)
	}
	if picture != filepath.Join(themeDir, "preview.png") {
		t.Fatalf("picture = %q", picture)
	}
	if data, err := os.ReadFile(picture); err != nil || string(data) != "png" {
		t.Fatalf("preview.png = %q, %v", data, err)
	}
}

func TestMakePreviewRefusesWhatIsNotAUserTheme(t *testing.T) {
	t.Setenv("HOME", t.TempDir())
	fakePreviewCommand(t, false)
	for _, name := range []string{"missing", "../etc", ".hidden", ""} {
		if _, err := MakePreview(name); err == nil {
			t.Errorf("MakePreview(%q) succeeded", name)
		}
	}
}

func TestMakePreviewReportsKaizianError(t *testing.T) {
	home := t.TempDir()
	t.Setenv("HOME", home)
	if err := os.MkdirAll(filepath.Join(home, ".config", "kaizian", "themes", "rohan"), 0o755); err != nil {
		t.Fatal(err)
	}
	fakePreviewCommand(t, true)
	_, err := MakePreview("rohan")
	if err == nil || !strings.Contains(err.Error(), "another picture is being taken") || strings.Contains(err.Error(), "cp:") {
		t.Fatalf("err = %v", err)
	}
}
