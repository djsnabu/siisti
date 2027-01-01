"""Build the macOS Safari temporary extension from the shared MV3 sources."""
import json
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / 'extension'
OUTPUT = ROOT / 'dist' / 'Siisti-Safari.zip'


def build(output=OUTPUT):
    manifest = json.loads((SOURCE / 'manifest.json').read_text(encoding='utf-8'))
    del manifest['minimum_chrome_version']
    del manifest['declarative_net_request']
    del manifest['web_accessible_resources']
    manifest['permissions'].remove('declarativeNetRequest')
    manifest['host_permissions'].remove('https://*.ytimg.com/*')
    scripts = next(group['js'] for group in manifest['content_scripts']
                   if 'content/content.js' in group['js'])
    scripts.insert(scripts.index('content/content.js'), 'content/thumbnails.js')

    output.parent.mkdir(exist_ok=True, parents=True)
    with ZipFile(output, 'w', compression=ZIP_DEFLATED) as package:
        package.writestr('manifest.json', json.dumps(manifest, indent=2) + '\n')
        package.write(ROOT / 'safari/thumbnails.js', 'content/thumbnails.js')
        for pattern in ('_locales/*/messages.json', 'icons/*.png', 'lib/*.js',
                        'background.js', 'content/*.js', 'content/*.css',
                        'ui/*.html', 'ui/*.css', 'ui/*.js'):
            for path in sorted(SOURCE.glob(pattern)):
                package.write(path, path.relative_to(SOURCE).as_posix())


if __name__ == '__main__':
    build()
    print(OUTPUT)
