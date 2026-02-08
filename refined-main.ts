import { App, Plugin, PluginSettingTab, Setting, TFolder, TFile, Events } from 'obsidian';

interface FolderIndexPluginSettings {
	autoCreateIndex: boolean;
	indexFileName: string;
	enableFolderIndexing: boolean;
}

const DEFAULT_SETTINGS: FolderIndexPluginSettings = {
	autoCreateIndex: false,
	indexFileName: "_index.md",
	enableFolderIndexing: true
}

export default class FolderIndexPlugin extends Plugin {
	settings: FolderIndexPluginSettings;
	private fileExplorer: any;
	private observer: MutationObserver;

	async onload() {
		await this.loadSettings();

		// Add settings tab
		this.addSettingTab(new FolderIndexSettingTab(this.app, this));

		if (this.settings.enableFolderIndexing) {
			// Initialize the plugin functionality
			this.initFolderIndexing();
		}
	}

	onunload() {
		// Clean up the observer if it exists
		if (this.observer) {
			this.observer.disconnect();
		}
	}

	async loadSettings() {
		this.settings = Object.assign({}, DEFAULT_SETTINGS, await this.loadData());
	}

	async saveSettings() {
		await this.saveData(this.settings);
	}

	initFolderIndexing() {
		// Wait for the UI to load
		this.app.workspace.onLayoutReady(() => {
			this.setupFolderIndexing();
		});
	}

	setupFolderIndexing() {
		// Get the file explorer
		const fileExplorers = this.app.workspace.getLeavesOfType('file-explorer');
		if (fileExplorers.length > 0) {
			this.fileExplorer = fileExplorers[0].view;
			
			// Set up mutation observer to watch for changes in the file explorer
			this.setupMutationObserver();
			
			// Process existing folders
			this.processExistingFolders();
		}
	}

	setupMutationObserver() {
		// Create a mutation observer to watch for changes in the file explorer
		this.observer = new MutationObserver((mutations) => {
			let shouldRefresh = false;
			
			for (const mutation of mutations) {
				if (mutation.type === 'childList') {
					// Check if new folder elements were added
					for (const node of Array.from(mutation.addedNodes)) {
						if (node.nodeType === Node.ELEMENT_NODE) {
							const element = node as HTMLElement;
							
							// Check if this is a folder element
							if (element.classList && 
								(element.classList.contains('nav-folder') || 
								 element.classList.contains('nav-folder-title'))) {
								shouldRefresh = true;
								break;
							}
							
							// Check child elements too
							const folderElements = element.querySelectorAll('.nav-folder, .nav-folder-title');
							if (folderElements.length > 0) {
								shouldRefresh = true;
								break;
							}
						}
					}
				}
			}
			
			if (shouldRefresh) {
				// Use setTimeout to ensure DOM is fully updated
				setTimeout(() => {
					this.processExistingFolders();
				}, 100);
			}
		});

		// Start observing the file explorer container
		if (this.fileExplorer && this.fileExplorer.containerEl) {
			this.observer.observe(this.fileExplorer.containerEl, {
				childList: true,
				subtree: true
			});
		}
	}

	processExistingFolders() {
		if (!this.fileExplorer || !this.fileExplorer.containerEl) return;

		// Find all folder elements
		const folderElements = this.fileExplorer.containerEl.querySelectorAll('.nav-folder');
		
		folderElements.forEach((folderEl: Element) => {
			const folderElement = folderEl as HTMLElement;
			
			// Get the folder path from the data attribute
			const folderPath = folderElement.getAttribute('data-path');
			if (!folderPath) return;

			// Check if this folder has an index file
			const hasIndex = this.hasIndexFile(folderPath);
			
			// Apply appropriate styling/class
			if (hasIndex) {
				folderElement.classList.add('folder-has-index');
			} else {
				folderElement.classList.remove('folder-has-index');
			}

			// Get the folder title element
			const titleEl = folderElement.querySelector('.nav-folder-title');
			if (!titleEl) return;

			// Remove existing event listeners to prevent duplicates
			(titleEl as HTMLElement).classList.remove('folder-index-handled');
			
			// Add event listener to the folder title
			if (!(titleEl as HTMLElement).classList.contains('folder-index-handled')) {
				(titleEl as HTMLElement).classList.add('folder-index-handled');
				
				// Store the original click handler to potentially restore it
				const originalClickHandler = (titleEl as HTMLElement).onclick;
				
				// Add our custom click handler
				titleEl.addEventListener('click', (event: MouseEvent) => {
					event.preventDefault();
					event.stopPropagation();
					
					// Check again if index exists (in case it was created after DOM load)
					const currentIndex = this.hasIndexFile(folderPath);
					
					if (currentIndex) {
						// Open the index file
						this.openIndexFile(folderPath);
					} else {
						// If no index exists, proceed with default behavior
						if (originalClickHandler) {
							originalClickHandler.call(titleEl, event);
						}
					}
				}, { passive: false });
				
				// Handle double-click to expand/collapse regardless of index file
				titleEl.addEventListener('dblclick', (event: MouseEvent) => {
					event.preventDefault();
					event.stopPropagation();
					this.toggleFolderExpanded(folderElement);
				});
			}
			
			// Handle the collapse/expand indicator separately to maintain original behavior
			const collapseIndicator = folderElement.querySelector('.nav-folder-collapse-indicator');
			if (collapseIndicator) {
				// Remove any existing custom handlers
				(collapseIndicator as HTMLElement).classList.remove('folder-collapse-handled');
				
				if (!(collapseIndicator as HTMLElement).classList.contains('folder-collapse-handled')) {
					(collapseIndicator as HTMLElement).classList.add('folder-collapse-handled');
					
					// Always allow the collapse indicator to work normally
					collapseIndicator.addEventListener('click', (event: MouseEvent) => {
						event.stopPropagation(); // Don't trigger folder open
						this.toggleFolderExpanded(folderElement);
					});
				}
			}
		});
	}

	hasIndexFile(folderPath: string): boolean {
		const indexPath = `${folderPath}/${this.settings.indexFileName}`;
		const abstractFile = this.app.vault.getAbstractFileByPath(indexPath);
		return abstractFile instanceof TFile; // Only return true if it's a file, not a folder
	}

	openIndexFile(folderPath: string) {
		const indexPath = `${folderPath}/${this.settings.indexFileName}`;
		const indexFile = this.app.vault.getAbstractFileByPath(indexPath) as TFile;
		
		if (indexFile) {
			// File exists, open it
			this.app.workspace.getLeaf().openFile(indexFile);
		} else if (this.settings.autoCreateIndex) {
			// File doesn't exist but auto-create is enabled
			const folderName = folderPath.split('/').pop() || 'Untitled';
			this.app.vault.create(indexPath, `# ${folderName}\n\nIndex file for ${folderName} folder`).then(file => {
				this.app.workspace.getLeaf().openFile(file);
			}).catch(error => {
				console.error(`Failed to create index file at ${indexPath}:`, error);
			});
		}
	}

	toggleFolderExpanded(folderElement: HTMLElement) {
		// Toggle the collapsed state of the folder
		const isCurrentlyCollapsed = folderElement.classList.contains('is-collapsed');
		
		if (isCurrentlyCollapsed) {
			folderElement.classList.remove('is-collapsed');
		} else {
			folderElement.classList.add('is-collapsed');
		}
	}

	onSettingsChange() {
		// Reload settings and reinitialize if needed
		this.loadSettings().then(() => {
			if (this.settings.enableFolderIndexing) {
				if (!this.observer) {
					this.setupFolderIndexing();
				} else {
					this.processExistingFolders();
				}
			} else {
				// Disable indexing - remove special classes and reset behavior
				if (this.observer) {
					this.observer.disconnect();
				}
				this.removeAllIndexClasses();
			}
		});
	}

	removeAllIndexClasses() {
		if (this.fileExplorer && this.fileExplorer.containerEl) {
			const folderElements = this.fileExplorer.containerEl.querySelectorAll('.nav-folder');
			folderElements.forEach((el: Element) => {
				el.classList.remove('folder-has-index');
			});
			
			const handledElements = this.fileExplorer.containerEl.querySelectorAll('.folder-index-handled');
			handledElements.forEach((el: Element) => {
				(el as HTMLElement).classList.remove('folder-index-handled');
			});
		}
	}
}

class FolderIndexSettingTab extends PluginSettingTab {
	plugin: FolderIndexPlugin;

	constructor(app: App, plugin: FolderIndexPlugin) {
		super(app, plugin);
		this.plugin = plugin;
	}

	display(): void {
		const {containerEl} = this;

		containerEl.empty();

		containerEl.createEl('h2', {text: 'Folder Index Plugin Settings'});

		new Setting(containerEl)
			.setName('Enable Folder Indexing')
			.setDesc('Enable the folder indexing functionality')
			.addToggle(toggle => toggle
				.setValue(this.plugin.settings.enableFolderIndexing)
				.onChange(async (value) => {
					this.plugin.settings.enableFolderIndexing = value;
					await this.plugin.saveSettings();
					this.plugin.onSettingsChange();
				}));

		new Setting(containerEl)
			.setName('Index file name')
			.setDesc('Name of the index file to look for in each folder (default: _index.md)')
			.addText(text => text
				.setPlaceholder('_index.md')
				.setValue(this.plugin.settings.indexFileName)
				.onChange(async (value) => {
					this.plugin.settings.indexFileName = value.trim() || '_index.md';
					await this.plugin.saveSettings();
					this.plugin.processExistingFolders(); // Re-process with new filename
				}));

		new Setting(containerEl)
			.setName('Auto-create index files')
			.setDesc('Automatically create index files if they don\'t exist when clicking a folder')
			.addToggle(toggle => toggle
				.setValue(this.plugin.settings.autoCreateIndex)
				.onChange(async (value) => {
					this.plugin.settings.autoCreateIndex = value;
					await this.plugin.saveSettings();
				}));

		containerEl.createEl('div', {
			cls: 'setting-item-description',
			text: 'Note: Clicking a folder with an index file will open the index file. Clicking the collapse icon (>) will expand/collapse the folder as usual.'
		});
	}
}