# Traditional Installer Packages

## Windows MSI Installer
```powershell
# Use WiX Toolset to create MSI
# Benefits:
# - Corporate IT friendly
# - Add/Remove Programs integration  
# - Group Policy deployment
# - Silent install options

# Create with:
candle installer.wxs
light installer.wixobj
```

## Mac PKG Installer  
```bash
# Use pkgbuild + productbuild
# Benefits:
# - Native Mac installer experience
# - Notarized for security
# - App Store ready
# - Gatekeeper compatible
```

## Linux Package Managers
```bash
# Debian/Ubuntu (.deb)
dpkg-deb --build clerk_1.0.0_amd64

# RHEL/Fedora (.rpm)  
rpkg build --spec clerk.spec

# Snap package (universal Linux)
snapcraft

# AppImage (portable Linux)
linuxdeploy --appimage
```

## Benefits
- ✅ Native OS integration
- ✅ Familiar install experience 
- ✅ Proper uninstall process
- ✅ Corporate deployment ready
- ❌ More complex to build/maintain
- ❌ Platform-specific packaging