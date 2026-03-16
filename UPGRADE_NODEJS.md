# 🔄 Node.js Upgrade Guide - Fluidez Profesional

## Current Status
- **Current Version**: Node.js 18.20.8
- **Required Version**: Node.js 20.x or higher
- **Reason**: LangChain and related packages require Node.js 20+

---

## ⚠️ IMPORTANT: Why Upgrade?

Your current setup shows these warnings:
```
npm warn EBADENGINE Unsupported engine {
npm warn EBADENGINE   package: '@langchain/core@1.1.32',
npm warn EBADENGINE   required: { node: '>=20' },
npm warn EBADENGINE   current: { node: 'v18.20.8', npm: '10.8.2' }
```

**Impact**:
- ❌ NotebookService tests fail
- ❌ Some LangChain features may not work
- ❌ Potential runtime issues in production
- ❌ Missing performance improvements

---

## 🚀 Method 1: Using nvm-windows (Recommended)

### Step 1: Install nvm-windows

1. Download latest release from:
   https://github.com/coreybutler/nvm-windows/releases
   
2. Download `nvm-setup.exe` (latest version)

3. Run the installer

4. Verify installation:
   ```bash
   nvm version
   ```

### Step 2: Install Node.js 20

```bash
# Install Node.js 20 LTS
nvm install 20

# List installed versions
nvm list

# Use Node.js 20
nvm use 20

# Verify
node --version
npm --version
```

### Step 3: Reinstall Dependencies

```bash
cd c:\Users\yrami\Downloads\Nueva carpeta\Voice_eng\fluidez-app

# Delete node_modules
rmdir /s /q node_modules

# Delete package-lock.json
del package-lock.json

# Clean npm cache
npm cache clean --force

# Reinstall dependencies
npm install
```

### Step 4: Verify Upgrade

```bash
# Check Node.js version (should be 20.x)
node --version

# Run tests
npm test

# Build project
npm run build
```

---

## 🚀 Method 2: Direct Installer

### Step 1: Download Node.js 20

1. Go to https://nodejs.org/
2. Click **LTS** (Long Term Support)
3. Download Windows Installer (.msi)
4. Run the installer
5. Follow installation wizard

### Step 2: Verify Installation

Open **new** terminal (important!):
```bash
node --version
npm --version
```

### Step 3: Reinstall Dependencies

```bash
cd c:\Users\yrami\Downloads\Nueva carpeta\Voice_eng\fluidez-app
npm install
```

---

## 🔧 Troubleshooting

### "nvm is not recognized"

**Solution**: 
1. Close and reopen terminal
2. Check nvm installation path: `C:\Users\%USERNAME%\AppData\Roaming\nvm`
3. Add to PATH manually if needed

### "Access Denied" during install

**Solution**: Run terminal as Administrator

### Dependencies fail to install

**Solution**:
```bash
# Clear npm cache
npm cache clean --force

# Delete node_modules
rmdir /s /q node_modules

# Delete lock file
del package-lock.json

# Reinstall
npm install
```

### Tests still fail after upgrade

**Solution**:
```bash
# Verify Node.js version
node --version  # Should show v20.x.x

# If still v18, switch with nvm
nvm use 20

# Reinstall dependencies
npm install
```

---

## ✅ Post-Upgrade Checklist

After upgrading, verify everything works:

```bash
# 1. Check versions
node --version      # Should be v20.x.x
npm --version       # Should be 10.x

# 2. Run linting
npm run lint

# 3. Run tests
npm test

# 4. Build project
npm run build

# 5. Start dev server
npm run dev
```

---

## 📊 Expected Results

### Before Upgrade (Node 18)
```
❌ NotebookService tests: FAIL
❌ LangChain warnings: YES
⚠️  Engine warnings: 7 packages
```

### After Upgrade (Node 20)
```
✅ NotebookService tests: PASS
✅ LangChain warnings: NO
✅ Engine warnings: 0 packages
```

---

## 🎯 Next Steps After Upgrade

1. **Configure Langfuse** (see LANGFUSE_SETUP.md)
2. **Run full test suite**
3. **Deploy to staging**
4. **Monitor Langfuse dashboard**

---

## 📞 Need Help?

- **nvm-windows issues**: https://github.com/coreybutler/nvm-windows/issues
- **Node.js issues**: https://github.com/nodejs/node/issues
- **Project-specific**: Check PROJECT_STATUS.md

---

**Estimated Time**: 10-15 minutes  
**Difficulty**: Easy  
**Risk**: Low (nvm allows multiple versions)
