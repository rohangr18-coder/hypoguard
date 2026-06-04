import os
import zipfile

FILES_TO_BUNDLE = [
    'index.html',
    'mobile.html',
    'style.css',
    'app.js',
    'manifest.json',
    'sw.js',
    'icon-192.png',
    'icon-512.png'
]

def main():
    print("=" * 60)
    print(" HypoGuard Mobile App ZIP Bundler for APK Compiler")
    print("=" * 60)
    
    zip_filename = 'hypoguard_app.zip'
    
    print(f"Creating bundle: {zip_filename}...")
    
    missing_files = []
    with zipfile.ZipFile(zip_filename, 'w', zipfile.ZIP_DEFLATED) as zipf:
        for file in FILES_TO_BUNDLE:
            if os.path.exists(file):
                print(f"  Adding {file}...")
                zipf.write(file)
            else:
                print(f"  Warning: {file} not found!")
                missing_files.append(file)
                
    print("-" * 60)
    if missing_files:
        print(f"Bundle completed with warnings. Missing files: {', '.join(missing_files)}")
    else:
        print("Bundle completed successfully! All assets packed.")
    
    print(f"Output archive: {os.path.abspath(zip_filename)}")
    print("\nNext Steps to Create Your APK:")
    print("1. Locate the file 'hypoguard_app.zip' in your project directory.")
    print("2. Visit a free web-to-apk converter online, such as:")
    print("   - Webintoapp (https://www.webintoapp.com/)")
    print("   - Apegecko (https://www.apegecko.com/)")
    print("3. Upload 'hypoguard_app.zip' as the project bundle.")
    print("4. Set the app name to 'HypoGuard' and set the start file to 'mobile.html'.")
    print("5. Click 'Generate' and download your installable '.apk' file!")
    print("=" * 60)

if __name__ == '__main__':
    main()
