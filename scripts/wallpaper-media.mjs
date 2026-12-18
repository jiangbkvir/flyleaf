export function dynamicWallpaperObjectKey(filename) {
  if (!/^[a-z0-9-]+\.mp4$/i.test(filename)) {
    throw new Error(`无效的动态壁纸文件名：${filename}`)
  }
  return `wallpapers/dynamic/video/${filename}`
}
