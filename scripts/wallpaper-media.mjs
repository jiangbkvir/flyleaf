export function dynamicWallpaperObjectKey(filename) {
  if (!/^[a-z0-9-]+\.mp4$/i.test(filename)) {
    throw new Error(`无效的动态壁纸文件名：${filename}`)
  }
  return `wallpapers/dynamic/video/${filename}`
}

export function mediaBucketNameFromConfig(config) {
  const binding = Array.isArray(config?.r2_buckets)
    ? config.r2_buckets.find((item) => item?.binding === 'MEDIA')
    : undefined
  const bucketName = binding?.bucket_name
  if (
    typeof bucketName !== 'string' ||
    !/^[a-z0-9][a-z0-9-]{1,61}[a-z0-9]$/.test(bucketName)
  ) {
    throw new Error('wrangler.jsonc 中缺少有效的 MEDIA R2 桶配置')
  }
  return bucketName
}

export function dynamicWallpaperUploadPath(bucketName, filename) {
  if (!/^[a-z0-9][a-z0-9-]{1,61}[a-z0-9]$/.test(bucketName)) {
    throw new Error(`无效的 R2 桶名：${bucketName}`)
  }
  return `${bucketName}/${dynamicWallpaperObjectKey(filename)}`
}
