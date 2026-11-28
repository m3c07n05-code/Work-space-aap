import { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Cloud,
  FolderCheck,
  FolderTree,
  FileText,
  ExternalLink,
  CheckCircle2,
  AlertCircle,
  Loader2,
  X,
  ShieldCheck,
  LogOut,
  Layers,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { googleSignIn, initAuth, logout, getAccessToken } from '@/lib/google-drive';
import { useDriveModal } from '@/lib/drive-store';
import {
  DRIVE_ROOT_FOLDER_NAME,
  exportCategorizedToGoogleDrive,
  fetchProjectFiles,
  getBackupPlanPreview,
} from '@/lib/project-bundler';

export default function GoogleDriveExportModal({ isOpen, onClose }) {
  const { target, setTarget } = useDriveModal();
  const mode = target?.mode || 'full';

  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [isAuthenticating, setIsAuthenticating] = useState(false);
  const [authError, setAuthError] = useState(null);

  // Project files cache for accurate preview count in full mode
  const [projectFiles, setProjectFiles] = useState([]);

  // Export State
  const [isExporting, setIsExporting] = useState(false);
  const [progress, setProgress] = useState({ percent: 0, message: '' });
  const [exportResult, setExportResult] = useState(null);
  const [exportError, setExportError] = useState(null);

  // Mandatory Confirmation Dialog before mutating Google Drive
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);

  // Initialize Auth state listener
  useEffect(() => {
    const unsubscribe = initAuth(
      (currentUser, accessToken) => {
        setUser(currentUser);
        setToken(accessToken);
      },
      () => {
        setUser(null);
        setToken(null);
      }
    );

    fetchProjectFiles()
      .then((files) => {
        if (files && files.length > 0) setProjectFiles(files);
      })
      .catch(() => {});

    return () => {
      if (typeof unsubscribe === 'function') unsubscribe();
    };
  }, []);

  // Reset transient result/error when modal opens for a new target
  useEffect(() => {
    if (isOpen) {
      setExportError(null);
      setExportResult(null);
      setShowConfirmDialog(false);
    }
  }, [isOpen, target]);

  const planPreview = useMemo(() => {
    return getBackupPlanPreview({ mode, target, projectFiles });
  }, [mode, target, projectFiles]);

  // Handle Google Sign-In
  const handleSignIn = async () => {
    setIsAuthenticating(true);
    setAuthError(null);
    try {
      const res = await googleSignIn();
      if (res) {
        setUser(res.user);
        setToken(res.accessToken);
      }
    } catch (err) {
      console.error('Sign-in failed:', err);
      setAuthError(err.message || 'เกิดข้อผิดพลาดในการลงชื่อเข้าใช้ Google');
    } finally {
      setIsAuthenticating(false);
    }
  };

  // Handle Logout
  const handleLogout = async () => {
    await logout();
    setUser(null);
    setToken(null);
    setExportResult(null);
  };

  // Prompt confirmation dialog before mutating Google Drive
  const handlePromptExport = () => {
    setShowConfirmDialog(true);
  };

  // Perform confirmed categorized direct upload (No ZIP)
  const handleConfirmedExport = async () => {
    setShowConfirmDialog(false);
    setIsExporting(true);
    setExportError(null);
    setExportResult(null);
    setProgress({ percent: 5, message: 'กำลังเตรียมโครงสร้างโฟลเดอร์และไฟล์รายรายการ...' });

    try {
      const currentToken = token || (await getAccessToken());
      if (!currentToken) {
        throw new Error('กรุณาลงชื่อเข้าใช้ Google เพื่อรับสิทธิ์เชื่อมต่อ Google Drive');
      }

      const result = await exportCategorizedToGoogleDrive({
        token: currentToken,
        mode,
        target,
        onProgress: (p) => setProgress(p),
      });

      setExportResult(result);
    } catch (err) {
      console.error('Export failed:', err);
      setExportError(err.message || 'การส่งออกไปยัง Google Drive ล้มเหลว');
    } finally {
      setIsExporting(false);
    }
  };

  if (!isOpen) return null;

  const modeBadgeLabel =
    mode === 'file'
      ? 'อัปโหลดรายไฟล์โดยตรง'
      : mode === 'category'
      ? 'อัปโหลดเฉพาะแฟ้มหมวดหมู่'
      : 'สำรองทั้งหมดแยกหมวดหมู่';

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-background/80 backdrop-blur-md">
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 15 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 15 }}
          className="relative w-full max-w-2xl bg-card border border-border/80 rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
        >
          {/* Header */}
          <div className="relative p-6 sm:p-7 border-b border-border/60 bg-gradient-to-r from-primary/10 via-background to-secondary/10">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3.5">
                <div className="w-12 h-12 rounded-2xl bg-primary/15 border border-primary/30 flex items-center justify-center text-primary shadow-inner shrink-0">
                  <Cloud className="w-6 h-6" />
                </div>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h2 className="text-xl font-bold font-display text-foreground tracking-tight">
                      สำรองไฟล์แยกหมวดหมู่ขึ้น Google Drive
                    </h2>
                    <span className="px-2.5 py-0.5 text-[11px] font-semibold bg-primary/15 text-primary border border-primary/20 rounded-full">
                      {modeBadgeLabel} · Direct Upload
                    </span>
                  </div>
                  <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">
                    สร้างโฟลเดอร์ <code className="px-1 py-0.5 rounded bg-muted font-mono text-foreground">{DRIVE_ROOT_FOLDER_NAME}</code> แยกหมวดหมู่และอัปโหลดไฟล์แต่ละรายการโดยตรงทันที (ไม่รวมเป็น ZIP)
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                disabled={isExporting}
                className="text-muted-foreground hover:text-foreground rounded-xl p-1.5 transition-colors cursor-pointer disabled:opacity-50"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Content Body */}
          <div className="p-6 sm:p-7 space-y-5 overflow-y-auto">
            {/* Scope Switcher if opened from a specific Glass Folder Card or Single File */}
            {mode !== 'full' && (
              <div className="p-3.5 rounded-2xl bg-primary/8 border border-primary/25 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                <div className="text-xs">
                  <span className="font-bold text-primary block">
                    {mode === 'file'
                      ? `เป้าหมาย: รายไฟล์เดียว (${target?.fileItem?.name || 'เอกสาร'})`
                      : `เป้าหมาย: แฟ้มหมวดหมู่ (${target?.title || target?.folderName})`}
                  </span>
                  <span className="text-muted-foreground">
                    ระบบจะจัดเก็บในโฟลเดอร์ {DRIVE_ROOT_FOLDER_NAME} / {planPreview.folders[0]?.folderName}
                  </span>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setTarget({ mode: 'full' })}
                  disabled={isExporting}
                  className="rounded-xl text-xs shrink-0 cursor-pointer border-primary/30 hover:bg-primary/10"
                >
                  สลับเป็นสำรองทั้งหมด (WORK 1–9 + โค้ด)
                </Button>
              </div>
            )}

            {/* Overview Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="p-3.5 rounded-2xl bg-muted/40 border border-border/60 flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-blue-500/10 text-blue-500">
                  <FolderTree className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-[11px] text-muted-foreground font-medium">โฟลเดอร์หลัก</div>
                  <div className="text-xs sm:text-sm font-bold text-foreground truncate max-w-[140px]" title={DRIVE_ROOT_FOLDER_NAME}>
                    {DRIVE_ROOT_FOLDER_NAME}
                  </div>
                </div>
              </div>

              <div className="p-3.5 rounded-2xl bg-muted/40 border border-border/60 flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-amber-500/10 text-amber-500">
                  <Layers className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-[11px] text-muted-foreground font-medium">หมวดหมู่โฟลเดอร์ย่อย</div>
                  <div className="text-sm font-bold text-foreground">
                    {planPreview.folders.length} โฟลเดอร์
                  </div>
                </div>
              </div>

              <div className="p-3.5 rounded-2xl bg-muted/40 border border-border/60 flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-emerald-500/10 text-emerald-500">
                  <FileText className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-[11px] text-muted-foreground font-medium">ไฟล์ที่จะอัปโหลดแยกตรง</div>
                  <div className="text-sm font-bold text-foreground">
                    {planPreview.totalFiles} ไฟล์ (ไม่บีบอัด)
                  </div>
                </div>
              </div>
            </div>

            {/* Categorized Folder Tree Preview */}
            <div className="p-4 rounded-2xl bg-muted/35 border border-border/70 space-y-2.5">
              <div className="flex items-center justify-between text-xs font-bold text-foreground">
                <span className="flex items-center gap-1.5">
                  <FolderCheck className="w-4 h-4 text-primary" />
                  โครงสร้างโฟลเดอร์ที่จะสร้างและอัปโหลดรายไฟล์บน Google Drive
                </span>
                <span className="text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
                  เปิดอ่าน/แก้ไขบน Drive ได้ทันที
                </span>
              </div>
              <div className="max-h-40 overflow-y-auto pr-1 space-y-1.5">
                {planPreview.folders.map((folder) => (
                  <div
                    key={folder.folderName}
                    className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-background/80 border border-border/60 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="font-semibold text-foreground truncate">{folder.folderName}</div>
                      <div className="text-[11px] text-muted-foreground truncate">
                        {folder.sampleFiles.join(' · ')}
                        {folder.count > folder.sampleFiles.length ? ` (+${folder.count - folder.sampleFiles.length} ไฟล์)` : ''}
                      </div>
                    </div>
                    <span className="px-2 py-0.5 rounded-lg bg-primary/10 text-primary font-mono text-[11px] font-semibold shrink-0">
                      {folder.count} ไฟล์
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Auth Section */}
            {!user ? (
              <div className="p-5 rounded-2xl border border-dashed border-primary/30 bg-primary/5 flex flex-col items-center text-center space-y-3.5">
                <div className="p-3 rounded-full bg-background border border-primary/20 shadow-sm">
                  <ShieldCheck className="w-6 h-6 text-primary" />
                </div>
                <div>
                  <h4 className="text-sm font-semibold text-foreground">
                    เชื่อมต่อบัญชี Google ของคุณเพื่อสร้างโฟลเดอร์และอัปโหลดไฟล์
                  </h4>
                  <p className="text-xs text-muted-foreground mt-1 max-w-md">
                    แอปจะขอสิทธิ์เข้าถึงเฉพาะไฟล์และโฟลเดอร์ที่แอปนี้สร้างขึ้นใน Google Drive ของคุณเท่านั้น (Least Privilege)
                  </p>
                </div>

                {authError && (
                  <div className="w-full text-xs text-destructive bg-destructive/10 border border-destructive/20 rounded-xl p-2.5 flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{authError}</span>
                  </div>
                )}

                <div className="w-full rounded-xl bg-muted/70 border border-border px-4 py-3 text-xs text-muted-foreground text-center">
                  ปุ่ม Sign in with Google ถูกนำออกจากระบบตามข้อกำหนด — สามารถจัดการการซิงค์และส่งออกผ่านศูนย์ควบคุมโหมดหลังบ้าน (/backend) ได้โดยตรง
                </div>
              </div>
            ) : (
              <div className="p-4 rounded-2xl bg-secondary/15 border border-secondary/30 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  {user.photoURL ? (
                    <img src={user.photoURL} alt={user.displayName} className="w-10 h-10 rounded-full border border-primary/20" />
                  ) : (
                    <div className="w-10 h-10 rounded-full bg-primary/20 text-primary font-bold flex items-center justify-center">
                      {user.displayName?.[0] || 'U'}
                    </div>
                  )}
                  <div>
                    <div className="text-sm font-semibold text-foreground flex items-center gap-1.5">
                      {user.displayName || 'ผู้ใช้ Google'}
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                    </div>
                    <div className="text-xs text-muted-foreground">{user.email}</div>
                  </div>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleLogout}
                  className="rounded-xl text-xs text-muted-foreground hover:text-destructive cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5 mr-1" />
                  ออกจากระบบ
                </Button>
              </div>
            )}

            {/* Progress Bar (when exporting) */}
            {isExporting && (
              <div className="p-4 rounded-2xl bg-muted/60 border border-border/80 space-y-2.5">
                <div className="flex items-center justify-between text-xs gap-2">
                  <span className="font-semibold text-foreground flex items-center gap-2 min-w-0 truncate">
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-primary shrink-0" />
                    <span className="truncate">{progress.message || 'กำลังประมวลผล...'}</span>
                  </span>
                  <span className="font-mono text-primary font-bold shrink-0">{progress.percent}%</span>
                </div>
                {progress.currentFolder && (
                  <div className="text-[11px] text-muted-foreground truncate">
                    โฟลเดอร์ปลายทาง: <span className="font-mono text-foreground">{progress.currentFolder}</span>
                  </div>
                )}
                <div className="w-full h-2 rounded-full bg-secondary/30 overflow-hidden">
                  <motion.div
                    className="h-full bg-gradient-to-r from-primary to-cyan-500 rounded-full"
                    animate={{ width: `${progress.percent}%` }}
                    transition={{ duration: 0.25 }}
                  />
                </div>
              </div>
            )}

            {/* Error Message */}
            {exportError && (
              <div className="p-4 rounded-2xl bg-destructive/10 border border-destructive/20 text-destructive text-xs sm:text-sm flex items-start gap-3">
                <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <div className="font-semibold">เกิดข้อผิดพลาดในการอัปโหลดไปยัง Google Drive</div>
                  <div>{exportError}</div>
                </div>
              </div>
            )}

            {/* Success Result */}
            {exportResult && (
              <div className="p-5 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 space-y-4">
                <div className="flex items-center gap-2.5 text-emerald-600 dark:text-emerald-400">
                  <CheckCircle2 className="w-6 h-6 shrink-0" />
                  <div>
                    <h4 className="text-sm font-bold">
                      สร้างโฟลเดอร์แยกหมวดหมู่และอัปโหลดไฟล์ขึ้น Google Drive สำเร็จ!
                    </h4>
                    <p className="text-xs text-muted-foreground">
                      สร้าง {exportResult.categoryFolders?.length || 1} โฟลเดอร์หมวดหมู่ และอัปโหลดไฟล์แยกโดยตรง {exportResult.totalFiles}/{exportResult.requestedFiles} ไฟล์เรียบร้อยแล้ว
                    </p>
                  </div>
                </div>

                {/* Root Folder Link */}
                <div className="flex flex-wrap gap-2 pt-1">
                  {exportResult.rootFolder?.webViewLink && (
                    <a
                      href={exportResult.rootFolder.webViewLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold shadow-sm transition-colors cursor-pointer"
                    >
                      <FolderCheck className="w-4 h-4" />
                      เปิดโฟลเดอร์หลัก {exportResult.rootFolderName}
                      <ExternalLink className="w-3 h-3 ml-0.5" />
                    </a>
                  )}
                </div>

                {/* Category Subfolder Links */}
                {exportResult.categoryFolders?.length > 0 && (
                  <div className="space-y-1.5">
                    <div className="text-[11px] font-semibold text-foreground">
                      โฟลเดอร์หมวดหมู่ที่สร้าง/อัปเดตบน Google Drive:
                    </div>
                    <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto">
                      {exportResult.categoryFolders.map((cf) => (
                        <a
                          key={cf.id}
                          href={cf.webViewLink || exportResult.rootFolder?.webViewLink}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-card hover:bg-muted border border-border text-[11px] font-medium text-foreground transition-colors"
                        >
                          <FolderTree className="w-3 h-3 text-primary" />
                          <span>{cf.name}</span>
                          <ExternalLink className="w-2.5 h-2.5 text-muted-foreground" />
                        </a>
                      ))}
                    </div>
                  </div>
                )}

                {/* Direct links to recently uploaded files (especially useful for single file / single category) */}
                {exportResult.uploadedFiles?.length > 0 && exportResult.uploadedFiles.length <= 12 && (
                  <div className="space-y-1.5 pt-1 border-t border-emerald-500/20">
                    <div className="text-[11px] font-semibold text-foreground">
                      ไฟล์ที่อัปโหลดขึ้น Google Drive โดยตรง:
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {exportResult.uploadedFiles.map((uf) => (
                        <a
                          key={uf.id}
                          href={uf.webViewLink}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-background hover:bg-muted border border-emerald-500/30 text-[11px] font-medium text-foreground transition-colors"
                        >
                          <FileText className="w-3 h-3 text-emerald-600" />
                          <span className="max-w-[180px] truncate">{uf.name}</span>
                          <ExternalLink className="w-2.5 h-2.5 text-muted-foreground" />
                        </a>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Action Footer (Zero ZIP Download Buttons) */}
          <div className="p-4 sm:p-6 border-t border-border/60 bg-muted/20 flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="text-xs text-muted-foreground flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
              <span>อัปโหลดไฟล์แยกโดยตรง ไม่รวมไฟล์ ZIP</span>
            </div>

            <div className="flex items-center gap-2.5 w-full sm:w-auto">
              <Button
                variant="outline"
                size="sm"
                onClick={onClose}
                disabled={isExporting}
                className="rounded-xl text-xs flex-1 sm:flex-none cursor-pointer"
              >
                ปิดหน้าต่าง
              </Button>

              <Button
                variant="default"
                size="sm"
                onClick={user ? handlePromptExport : handleSignIn}
                disabled={isExporting || isAuthenticating}
                className="rounded-xl text-xs font-semibold bg-gradient-to-r from-primary to-blue-600 hover:from-primary/90 hover:to-blue-700 text-primary-foreground shadow-md flex-1 sm:flex-none cursor-pointer"
              >
                {isExporting ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" />
                    กำลังสร้างโฟลเดอร์และอัปโหลด...
                  </>
                ) : user ? (
                  <>
                    <Cloud className="w-3.5 h-3.5 mr-1.5" />
                    สร้างโฟลเดอร์และอัปโหลดไฟล์ตรง ({planPreview.totalFiles} ไฟล์)
                  </>
                ) : (
                  <>
                    <ShieldCheck className="w-3.5 h-3.5 mr-1.5" />
                    เข้าสู่ระบบเพื่ออัปโหลดไป Google Drive
                  </>
                )}
              </Button>
            </div>
          </div>
        </motion.div>
      </div>

      {/* Explicit User Confirmation Dialog */}
      {showConfirmDialog && (
        <div className="fixed inset-0 z-[60] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 12 }}
            className="w-full max-w-md bg-card dark:bg-zinc-900 text-card-foreground border border-border rounded-3xl p-6 sm:p-7 shadow-2xl flex flex-col items-center text-center relative z-20"
            style={{ backgroundColor: 'var(--card, #ffffff)' }}
          >
            <div className="w-14 h-14 rounded-2xl bg-primary/15 border border-primary/30 text-primary flex items-center justify-center mb-4 shadow-sm shrink-0">
              <FolderTree className="w-7 h-7 text-primary" />
            </div>

            <h3 className="text-lg font-bold text-foreground font-display tracking-tight">
              ยืนยันการสร้างโฟลเดอร์และอัปโหลดรายไฟล์?
            </h3>

            <p className="text-xs sm:text-sm text-muted-foreground mt-2 leading-relaxed">
              ระบบจะสร้างโฟลเดอร์หลัก <strong className="text-foreground font-semibold">"{DRIVE_ROOT_FOLDER_NAME}"</strong> พร้อมโฟลเดอร์ย่อยแยกหมวดหมู่ และอัปโหลดไฟล์แยกแต่ละรายการโดยตรง (ไม่ใช้ ZIP):
            </p>

            <div className="w-full mt-2.5 mb-4 p-3 rounded-2xl bg-muted/70 border border-border/80 text-xs text-left space-y-2">
              <div className="flex items-center justify-between text-muted-foreground border-b border-border/40 pb-1.5">
                <span>บัญชี Google Drive:</span>
                <span className="font-semibold text-primary truncate max-w-[200px]">{user?.email}</span>
              </div>
              <div className="flex items-center justify-between text-muted-foreground border-b border-border/40 pb-1.5">
                <span>โฟลเดอร์หมวดหมู่ย่อย:</span>
                <span className="font-semibold text-foreground">{planPreview.folders.length} หมวดหมู่</span>
              </div>
              <div className="flex items-center justify-between text-muted-foreground border-b border-border/40 pb-1.5">
                <span>จำนวนไฟล์แยกทั้งหมด:</span>
                <span className="font-semibold text-foreground">{planPreview.totalFiles} ไฟล์</span>
              </div>
              <div className="flex items-center justify-between text-muted-foreground">
                <span>รูปแบบการจัดเก็บ:</span>
                <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                  รายไฟล์แยกตามหมวดหมู่ (No ZIP)
                </span>
              </div>
            </div>

            <div className="flex items-center gap-3 w-full">
              <Button
                variant="outline"
                onClick={() => setShowConfirmDialog(false)}
                className="rounded-xl flex-1 text-xs py-2.5 cursor-pointer border-border hover:bg-muted"
              >
                ยกเลิก (Cancel)
              </Button>
              <Button
                variant="default"
                onClick={handleConfirmedExport}
                className="rounded-xl flex-1 text-xs font-semibold py-2.5 bg-primary hover:bg-primary/90 text-primary-foreground cursor-pointer shadow-md"
              >
                ยืนยันอัปโหลดตรง (Confirm)
              </Button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
