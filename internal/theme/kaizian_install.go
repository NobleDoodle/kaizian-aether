package theme

import (
	"fmt"
	"path/filepath"
	"regexp"
	"strings"

	"aether/internal/kaizian"
)

var kaizianThemeNamePattern = regexp.MustCompile(`^[A-Za-z0-9][A-Za-z0-9_.-]{0,63}$`)

// ValidKaizianThemeName reports whether name is safe as a theme directory and
// command argument.
func ValidKaizianThemeName(name string) bool {
	return kaizianThemeNamePattern.MatchString(name)
}

// SaveAndApplyKaizianTheme keeps bundle replacement and activation in one transaction.
func (w *Writer) SaveAndApplyKaizianTheme(state *ThemeState, settings Settings, name string) (*ApplyResult, error) {
	if !ValidKaizianThemeName(name) {
		return nil, fmt.Errorf("invalid Kaizian theme name %q", name)
	}
	target := filepath.Join(kaizian.UserThemesDir(), name)
	if err := w.generateKaizianTheme(state, settings, target, name); err != nil {
		return nil, err
	}
	return &ApplyResult{Success: true, IsKaizian: true, ThemePath: target}, nil
}

// InstallKaizianTheme generates a new named Kaizian theme and activates it.
// Existing themes are never overwritten by web imports.
func (w *Writer) InstallKaizianTheme(state *ThemeState, settings Settings, name string) error {
	if !ValidKaizianThemeName(name) {
		return fmt.Errorf("invalid Kaizian theme name %q", name)
	}
	name = strings.ToLower(name)
	if !kaizian.IsInstalled() {
		return fmt.Errorf("kaizian is not installed")
	}
	if kaizian.ThemeExists(name) {
		return fmt.Errorf("Kaizian theme %q already exists", name)
	}

	targetDir := filepath.Join(kaizian.UserThemesDir(), name)
	if err := w.generateKaizianTheme(state, settings, targetDir, name); err != nil {
		return fmt.Errorf("install Kaizian theme %q: %w", name, err)
	}
	return nil
}
