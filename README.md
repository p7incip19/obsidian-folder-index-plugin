# Folder Index Plugin for Obsidian

This plugin allows you to bind `_index.md` files (or any other filename of your choice) to folders in Obsidian. When a folder contains an index file, clicking on the folder name will open that index file instead of expanding the folder. Clicking the collapse/expand icon (>) still works as normal to show/hide the folder contents.

## Features

- Click on a folder name to open its index file (e.g., `_index.md`)
- Click on the collapse icon (>) to expand/collapse the folder as usual
- Works alongside Manual Sort and other folder management plugins
- Configurable index file name (defaults to `_index.md`)
- Option to automatically create index files when clicking folders without them
- Visual indicator for folders that have index files

## Installation

1. Download the plugin files
2. Create a folder in your Obsidian vault's `.obsidian/plugins/` directory with the name `folder-index-plugin`
3. Copy all the plugin files to this directory
4. Enable the plugin in Obsidian's settings under Community Plugins

## Configuration

- **Enable Folder Indexing**: Turn the functionality on/off
- **Index file name**: Specify the name of the index file to look for (default: `_index.md`)
- **Auto-create index files**: Automatically create index files when clicking folders that don't have them

## How It Works

1. The plugin scans your vault for folders containing an index file (by default, `_index.md`)
2. For folders with an index file:
   - Clicking the folder name opens the index file
   - Clicking the collapse icon (>) expands/collapses the folder
3. For folders without an index file:
   - Clicking the folder name expands/collapses the folder (normal behavior)
   - Clicking the collapse icon (>) expands/collapses the folder

## Compatibility

This plugin is designed to work alongside other file explorer plugins like Manual Sort. It modifies the behavior of the native file explorer without interfering with other plugins' functionality.

## Development

To build the plugin from source:

1. Install dependencies: `npm install`
2. Build: `npm run build`
3. For development: `npm run dev`

## License

MIT