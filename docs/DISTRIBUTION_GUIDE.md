# Quick Setup: Build and Distribute Clerk Image

## 🚀 Build and Push Image (One Time Setup)

```powershell
# 1. Build the image locally
docker build -t copaw-clerk:latest -f deploy/Dockerfile .

# 2. Test the image works
docker run --rm copaw-clerk:latest python -c "
import copaw
import google_workspace_mcp  
print('✅ Image works!')
"

# 3. Tag for GitHub Container Registry
docker tag copaw-clerk:latest ghcr.io/YOUR_USERNAME/copaw-clerk:latest

# 4. Login to GitHub Container Registry
$env:GITHUB_TOKEN = "YOUR_GITHUB_TOKEN"
echo $env:GITHUB_TOKEN | docker login ghcr.io -u YOUR_USERNAME --password-stdin

# 5. Push the image
docker push ghcr.io/YOUR_USERNAME/copaw-clerk:latest

# 6. Make it public (so users can download without login)
# Go to https://github.com/YOUR_USERNAME?tab=packages
# Click on copaw-clerk package
# Go to Package settings → Change visibility to Public
```

## 📦 User Installation Process (Super Fast)

Users just run:
```powershell
# Download and run installer
Invoke-WebRequest -Uri "https://raw.githubusercontent.com/YOUR_USERNAME/copaw/main/scripts/install-clerk.ps1" -OutFile "install-clerk.ps1"
powershell -ExecutionPolicy Bypass -File install-clerk.ps1
```

This will:
1. **Download pre-built image** (5-10 seconds instead of 5-10 minutes building)
2. **Create start/stop scripts** on their desktop
3. **Auto-open browser** to http://127.0.0.1:8088

## 💡 Benefits of Pre-built Image Approach

### ✅ For Users:
- **90% faster installation** (download vs build)
- **More reliable** (no build failures)
- **Works offline** after first download
- **Consistent experience** across all machines

### ✅ For You:
- **Build once, distribute many times**
- **Easier support** (everyone has same image)
- **Automatic security updates** via image rebuilds
- **Professional distribution** like Docker Hub apps

## 🔄 Update Process

When you update Clerk:
```powershell
# Build new version
docker build -t ghcr.io/YOUR_USERNAME/copaw-clerk:v1.1.0 -f deploy/Dockerfile .

# Push new version  
docker push ghcr.io/YOUR_USERNAME/copaw-clerk:v1.1.0

# Tag as latest
docker tag ghcr.io/YOUR_USERNAME/copaw-clerk:v1.1.0 ghcr.io/YOUR_USERNAME/copaw-clerk:latest
docker push ghcr.io/YOUR_USERNAME/copaw-clerk:latest
```

Users get updates by running:
```powershell
docker pull ghcr.io/YOUR_USERNAME/copaw-clerk:latest
docker compose restart clerk
```

## 🎯 Recommended Next Steps

1. **Test locally**: Build and run the image to make sure everything works
2. **Push to registry**: Upload to GitHub Container Registry  
3. **Update installer**: Point to your registry URL
4. **Create release**: Package installer for easy distribution
5. **Setup CI/CD**: Use GitHub Actions to automate builds

This approach transforms Clerk from "developer tool with complex setup" to "regular software that installs in 30 seconds" 🚀