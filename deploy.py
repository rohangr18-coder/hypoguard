import os
import zipfile
import json
import urllib.request
import urllib.error
import tempfile

FILES_TO_DEPLOY = ['index.html', 'mobile.html', 'style.css', 'app.js']
NETLIFY_API_URL = "https://api.netlify.com/api/v1"

def create_zip():
    temp_dir = tempfile.gettempdir()
    zip_path = os.path.join(temp_dir, 'hypoguard_deploy.zip')
    
    print("Packaging files into ZIP...")
    with zipfile.ZipFile(zip_path, 'w', zipfile.ZIP_DEFLATED) as zipf:
        for file in FILES_TO_DEPLOY:
            if os.path.exists(file):
                print(f"  Adding {file}...")
                zipf.write(file)
            else:
                print(f"  Warning: {file} not found!")
                
    return zip_path

def api_request(url, data=None, headers=None, method='GET'):
    if headers is None:
        headers = {}
    
    req = urllib.request.Request(url, data=data, headers=headers, method=method)
    try:
        with urllib.request.urlopen(req) as response:
            return response.status, response.read()
    except urllib.error.HTTPError as e:
        return e.code, e.read()
    except urllib.error.URLError as e:
        print(f"Network error: {e.reason}")
        return 0, str(e.reason).encode()

def main():
    print("=" * 60)
    print(" HypoGuard Netlify Static Deployment Utility")
    print("=" * 60)
    
    # 1. Get Auth Token
    token = os.environ.get('NETLIFY_AUTH_TOKEN')
    if not token:
        token = input("Enter your Netlify Personal Access Token: ").strip()
        if not token:
            print("Error: Netlify Auth Token is required.")
            return
            
    headers = {
        "Authorization": f"Bearer {token}",
        "Content-Type": "application/json"
    }
    
    # 2. Check if deploying to new or existing site
    site_id = input("Enter Netlify Site ID (press Enter to create a NEW site): ").strip()
    
    if not site_id:
        print("Creating a new site on Netlify...")
        create_site_url = f"{NETLIFY_API_URL}/sites"
        site_data = json.dumps({
            "name": f"hypoguard-telemetry-{os.urandom(4).hex()}"
        }).encode('utf-8')
        
        status, response_body = api_request(create_site_url, data=site_data, headers=headers, method='POST')
        
        if status not in [200, 201]:
            print(f"Error creating site: Code {status}")
            print(response_body.decode('utf-8'))
            return
            
        site_info = json.loads(response_body.decode('utf-8'))
        site_id = site_info['id']
        site_name = site_info['name']
        print(f"Created site: '{site_name}' with ID: {site_id}")
    
    # 3. Zip files
    zip_path = create_zip()
    
    # 4. Upload zip
    print(f"Uploading files to site {site_id}...")
    deploy_url = f"{NETLIFY_API_URL}/sites/{site_id}/deploys"
    
    with open(zip_path, 'rb') as f:
        zip_data = f.read()
        
    upload_headers = {
        "Authorization": f"Bearer {token}",
        "Content-Type": "application/zip"
    }
    
    status, response_body = api_request(deploy_url, data=zip_data, headers=upload_headers, method='POST')
    
    # Clean up temp zip
    try:
        os.remove(zip_path)
    except OSError:
        pass
        
    if status in [200, 201, 202]:
        deploy_info = json.loads(response_body.decode('utf-8'))
        print("\n" + "=" * 60)
        print(" DEPLOYMENT SUCCESSFUL!")
        print("=" * 60)
        print(f"Live URL:       {deploy_info['ssl_url'] or deploy_info['url']}")
        print(f"Admin Dashboard: {deploy_info['admin_url']}")
        print(f"Site ID:        {site_id}")
        print("=" * 60)
    else:
        print(f"\nUpload failed: Code {status}")
        print(response_body.decode('utf-8'))

if __name__ == '__main__':
    main()
