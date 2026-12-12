# Aether Kaizian shell plugins

Native `kaizian-shell` overlays for selecting wallpapers and Aether blueprints. Both use Kaizian shell colors and call the headless `aether` CLI, so the Aether GUI does not need to be open.

## Install

From the repository root:

```bash
make install-kaizian-plugins
```

## Open

```bash
kaizian-shell shell toggle aether.wallpapers '{}'
kaizian-shell shell toggle aether.blueprints '{}'
```

## Validate

```bash
kaizian plugin validate contrib/quickshell/wallpapers
kaizian plugin validate contrib/quickshell/blueprints
qmllint -I /usr/share/kaizian/shell contrib/quickshell/wallpapers/*.qml
qmllint -I /usr/share/kaizian/shell contrib/quickshell/blueprints/*.qml
```

See [the shell plugin guide](../../docs/quickshell.md) for keybinds, controls, and troubleshooting.
