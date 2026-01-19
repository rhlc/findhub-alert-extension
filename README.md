# Find Hub Location Alert

A Chrome extension that provides audible notifications when a person's location changes in Google Find Hub (Find My Device).

## Features

- Real-time monitoring of location changes on Google Find Hub
- Audible alerts when a tracked person moves
- Configurable check interval (5-300 seconds)
- Activity history showing recent location changes
- Easy toggle to enable/disable monitoring

## Installation

1. Clone or download this repository
2. Open Chrome and go to `chrome://extensions/`
3. Enable "Developer mode" in the top right
4. Click "Load unpacked" and select the extension folder

## Usage

1. Navigate to [Google Find Hub](https://www.google.com/android/find)
2. Click the extension icon to open the popup
3. Toggle monitoring on/off as needed
4. Adjust the check interval to your preference
5. View recent activity in the history section

## Permissions

- `activeTab` - Access to the current tab
- `scripting` - Inject content scripts
- `storage` - Save user preferences
- `notifications` - Display notifications
- `offscreen` - Play audio alerts

## License

MIT
