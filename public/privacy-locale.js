(function () {
  var STORAGE_KEY = 'flyleaf.v1.locale'
  var supported = ['zh-CN', 'zh-TW', 'en-US', 'ja-JP']
  var copy = {
    'zh-CN': {
      localeLabel: '语言',
      metaDescription: '扉页 Flyleaf 浏览器扩展隐私政策',
      title: '扉页 Flyleaf 浏览器扩展隐私政策',
      updated: '最后更新：2026 年 12 月 21 日',
      intro:
        '扉页 Flyleaf 是个人导航与新标签页扩展。你可以不登录而在本机使用；只有选择登录连接账户后，数据才会通过扉页云端进行同步。',
      accessTitle: '扩展访问的数据',
      accessLocal:
        '扩展在本机保存你创建或导入的书签、分类、搜索引擎、布局、壁纸设置、小组件、备忘录和待办事项。',
      accessAccount:
        '登录时，邮箱和密码只在扉页网站的登录页面输入。扩展不会读取密码；授权完成后，扩展本地保存一个用于访问账户同步服务的会话令牌。',
      accessSync:
        '登录同步时，扉页云端接收账户标识、显示名称，以及用于恢复首页的数据。你上传或同步自定义图片和视频时，媒体文件保存在扉页云端存储中。',
      accessPublic:
        '开启公开主页后，你选择公开的数据可被任何访问者读取；隐藏的数据不会包含在公开主页中。关闭公开主页后，公开访问会停止。',
      accessLocation:
        '使用天气定位功能时，浏览器会先请求定位授权；定位坐标会发送给 BigDataCloud 反向地理编码服务以取得地区名称。',
      accessLookup:
        '使用 IP 查询时，扩展会通过 60s 接口获取当前出口 IP，并把当前或手动输入的 IP 发送给 ipwho.is 解析归属地。手机号归属地组件使用随扩展打包的离线号段库，在本机完成解析，手机号不会上传。',
      accessBookmarks:
        '只有在你主动点击“一键导入浏览器书签”并授权后，扩展才会读取浏览器书签的标题、网址和目录结构。扩展不会读取浏览记录、已打开的标签页、Cookie 或其他浏览数据；你可以随时在 Chrome 扩展详情中撤销书签权限。',
      purposeTitle: '数据用途与分享',
      purpose:
        '本机数据用于展示和运行你的新标签页；登录后的数据仅用于账户同步、公开主页和你主动使用的媒体功能。扉页不出售这些数据，也不将其用于广告画像。搜索内容由你选择的搜索引擎接收；每日信息和壁纸请求会连接相应的数据服务。',
      history:
        '扩展不会读取浏览历史、已打开的标签页或 Cookie，也不会把书签内容发送给搜索引擎，除非你主动打开或搜索相关网址。',
      storageTitle: '数据存储与保留',
      storageLocal:
        '未登录时，书签、设置和小组件数据保存在当前浏览器扩展的本地存储中。登录后，账号资料和同步数据保存在由 Cloudflare 托管的扉页云端服务中；扩展令牌保存在扩展本地。卸载扩展或清除浏览器扩展数据会删除本地副本。退出登录会撤销当前扩展会话，但不会自动删除云端账号资料。',
      bookmarkImport:
        '未在合并预览中勾选的书签不会写入扉页，也不会上传。确认导入后，勾选的书签按现有机制保存在本机；登录后跟随账户同步机制同步。',
      contactBefore: '你可以关闭公开主页或退出扩展账户。如需处理云端账号数据，请通过 ',
      contactLink: '扉页 GitHub 仓库',
      contactAfter: '联系维护者。',
      thirdPartyTitle: '第三方服务',
      thirdParty:
        '账户同步和自定义媒体服务由扉页云端服务提供（托管于 Cloudflare）；每日信息与当前 IP 接口使用 api.diaomao.icu；IP 归属地解析由 ipwho.is 提供；必应壁纸会请求壁纸数据服务；定位地区解析由 BigDataCloud 提供。第三方服务会按其自身政策处理收到的网络请求信息。',
      customApi:
        '如果你在扩展设置中填写自定义 60s API 地址并点击“授权域名”，扩展只会申请该地址所属的单个域名权限，用于请求该 API。扩展不会因此读取你访问的其他网站内容。',
      securityTitle: '安全与联系',
      security:
        '扩展使用 Chrome Identity 打开扉页网站完成账户授权，不依赖第三方 Cookie。账户同步请求使用 HTTPS；会话令牌只保存在扩展本地，并可通过退出登录撤销。政策更新会发布在本页面。',
    },
    'zh-TW': {
      localeLabel: '語言',
      metaDescription: '扉頁 Flyleaf 瀏覽器擴充功能隱私政策',
      title: '扉頁 Flyleaf 瀏覽器擴充功能隱私政策',
      updated: '最後更新：2026 年 12 月 21 日',
      intro:
        '扉頁 Flyleaf 是個人導覽與新分頁擴充功能。你可以不登入而在本機使用；只有選擇登入連接帳戶後，資料才會透過扉頁雲端進行同步。',
      accessTitle: '擴充功能存取的資料',
      accessLocal:
        '擴充功能在本機儲存你建立或匯入的書籤、分類、搜尋引擎、版面、桌布設定、小工具、備忘錄和待辦事項。',
      accessAccount:
        '登入時，電子郵件和密碼只在扉頁網站的登入頁面輸入。擴充功能不會讀取密碼；授權完成後，擴充功能會在本機儲存用於存取帳戶同步服務的工作階段權杖。',
      accessSync:
        '登入同步時，扉頁雲端會接收帳戶識別碼、顯示名稱，以及用於還原首頁的資料。你上傳或同步自訂圖片和影片時，媒體檔案會保存在扉頁雲端儲存中。',
      accessPublic:
        '開啟公開首頁後，你選擇公開的資料可被任何訪客讀取；隱藏的資料不會包含在公開首頁中。關閉公開首頁後，公開存取會停止。',
      accessLocation:
        '使用天氣定位功能時，瀏覽器會先請求定位授權；定位座標會傳送給 BigDataCloud 反向地理編碼服務以取得地區名稱。',
      accessLookup:
        '使用 IP 查詢時，擴充功能會透過 60s 介面取得目前出口 IP，並把目前或手動輸入的 IP 傳送給 ipwho.is 解析歸屬地。手機號碼歸屬地小工具使用隨擴充功能打包的離線號段庫，在本機完成解析，手機號碼不會上傳。',
      accessBookmarks:
        '只有在你主動點擊「一鍵匯入瀏覽器書籤」並授權後，擴充功能才會讀取瀏覽器書籤的標題、網址和目錄結構。擴充功能不會讀取瀏覽記錄、已開啟的分頁、Cookie 或其他瀏覽資料；你可以隨時在 Chrome 擴充功能詳情中撤銷書籤權限。',
      purposeTitle: '資料用途與分享',
      purpose:
        '本機資料用於顯示和執行你的新分頁；登入後的資料僅用於帳戶同步、公開首頁和你主動使用的媒體功能。扉頁不出售這些資料，也不將其用於廣告畫像。搜尋內容由你選擇的搜尋引擎接收；每日資訊和桌布請求會連接相應的資料服務。',
      history:
        '擴充功能不會讀取瀏覽記錄、已開啟的分頁或 Cookie，也不會把書籤內容傳送給搜尋引擎，除非你主動開啟或搜尋相關網址。',
      storageTitle: '資料儲存與保留',
      storageLocal:
        '未登入時，書籤、設定和小工具資料保存在目前瀏覽器擴充功能的本機儲存中。登入後，帳號資料和同步資料保存在由 Cloudflare 託管的扉頁雲端服務中；擴充功能權杖保存在本機。解除安裝擴充功能或清除瀏覽器擴充功能資料會刪除本機副本。登出會撤銷目前擴充功能工作階段，但不會自動刪除雲端帳號資料。',
      bookmarkImport:
        '未在合併預覽中勾選的書籤不會寫入扉頁，也不會上傳。確認匯入後，勾選的書籤會依現有機制保存在本機；登入後跟隨帳戶同步機制同步。',
      contactBefore: '你可以關閉公開首頁或登出擴充功能帳戶。如需處理雲端帳號資料，請透過 ',
      contactLink: '扉頁 GitHub 儲存庫',
      contactAfter: '聯絡維護者。',
      thirdPartyTitle: '第三方服務',
      thirdParty:
        '帳戶同步和自訂媒體服務由扉頁雲端服務提供（託管於 Cloudflare）；每日資訊與目前 IP 介面使用 api.diaomao.icu；IP 歸屬地解析由 ipwho.is 提供；Bing 桌布會請求桌布資料服務；定位地區解析由 BigDataCloud 提供。第三方服務會依其自身政策處理收到的網路請求資訊。',
      customApi:
        '如果你在擴充功能設定中填寫自訂 60s API 位址並點擊「授權網域」，擴充功能只會申請該位址所屬的單一網域權限，用於請求該 API。擴充功能因此不會讀取你造訪的其他網站內容。',
      securityTitle: '安全與聯絡',
      security:
        '擴充功能使用 Chrome Identity 開啟扉頁網站完成帳戶授權，不依賴第三方 Cookie。帳戶同步請求使用 HTTPS；工作階段權杖只保存在擴充功能本機，並可透過登出撤銷。政策更新會發佈在本頁面。',
    },
    'en-US': {
      localeLabel: 'Language',
      metaDescription: 'Flyleaf browser extension privacy policy',
      title: 'Flyleaf Browser Extension Privacy Policy',
      updated: 'Last updated: December 21, 2026',
      intro:
        'Flyleaf is a personal navigation and new-tab extension. You can use it locally without signing in; data is synchronized through Flyleaf Cloud only after you choose to connect an account.',
      accessTitle: 'Data accessed by the extension',
      accessLocal:
        'The extension stores the bookmarks, categories, search engines, layouts, wallpaper settings, widgets, memos, and tasks that you create or import on this device.',
      accessAccount:
        'When you sign in, your email and password are entered only on the Flyleaf website. The extension never reads your password. After authorization, the extension stores a session token locally to access account synchronization services.',
      accessSync:
        'During account sync, Flyleaf Cloud receives an account identifier, display name, and the data needed to restore your homepage. Custom images and videos that you upload or sync are stored in Flyleaf Cloud storage.',
      accessPublic:
        'When a public homepage is enabled, data you choose to publish can be read by any visitor. Hidden data is not included in the public homepage. Disabling the public homepage stops public access.',
      accessLocation:
        'When you use weather location, the browser first asks for location permission. Coordinates are sent to the BigDataCloud reverse geocoding service to obtain a place name.',
      accessLookup:
        'For IP lookup, the extension obtains your current outbound IP through the 60s API and sends the current or manually entered IP to ipwho.is for location resolution. The phone number lookup widget uses an offline prefix database bundled with the extension, so phone numbers are resolved locally and are never uploaded.',
      accessBookmarks:
        'The extension reads browser bookmark titles, URLs, and folder structure only after you select “Import browser bookmarks” and grant permission. It does not read browsing history, open tabs, cookies, or other browsing data; you can revoke bookmark access at any time in Chrome extension details.',
      purposeTitle: 'How data is used and shared',
      purpose:
        'Local data is used to display and run your new tab. Data associated with an account is used only for synchronization, public homepages, and media features you choose to use. Flyleaf does not sell this data or use it for advertising profiles. Search terms are received by the search engine you select; daily information and wallpaper requests connect to their respective data services.',
      history:
        'The extension does not read browsing history, open tabs, or cookies, and it does not send bookmark content to search engines unless you open or search for a related URL yourself.',
      storageTitle: 'Data storage and retention',
      storageLocal:
        'Without an account, bookmarks, settings, and widget data are stored in the local storage of the current browser extension. After signing in, account information and synchronized data are stored in the Flyleaf cloud service hosted on Cloudflare, while the extension token remains local. Uninstalling the extension or clearing extension data deletes local copies. Signing out revokes the current extension session but does not automatically delete cloud account data.',
      bookmarkImport:
        'Bookmarks that you do not select in the merge preview are never written to Flyleaf or uploaded. After you confirm the import, selected bookmarks are stored locally using the existing storage mechanism and follow the existing account sync mechanism after you sign in.',
      contactBefore:
        'You can disable your public homepage or sign out of the extension account. To request handling of cloud account data, contact the maintainers through the ',
      contactLink: 'Flyleaf GitHub repository',
      contactAfter: '.',
      thirdPartyTitle: 'Third-party services',
      thirdParty:
        'Account synchronization and custom media are provided by the Flyleaf cloud service hosted on Cloudflare. Daily information and current IP endpoints use api.diaomao.icu. IP location resolution is provided by ipwho.is, Bing wallpapers request a wallpaper data service, and location resolution is provided by BigDataCloud. Third-party services process received request information under their own policies.',
      customApi:
        'If you enter a custom 60s API URL in extension settings and select “Grant domain,” the extension requests permission only for that single domain so it can call that API. This does not give the extension access to content on other websites you visit.',
      securityTitle: 'Security and contact',
      security:
        'The extension uses Chrome Identity to open the Flyleaf website for account authorization and does not rely on third-party cookies. Account synchronization uses HTTPS. The session token is stored only in the extension locally and can be revoked by signing out. Policy updates will be published on this page.',
    },
    'ja-JP': {
      localeLabel: '言語',
      metaDescription: 'Flyleaf ブラウザ拡張機能のプライバシーポリシー',
      title: 'Flyleaf ブラウザ拡張機能プライバシーポリシー',
      updated: '最終更新：2026年12月21日',
      intro:
        'Flyleaf は個人用ナビゲーションと新しいタブページの拡張機能です。ログインせずにローカルで利用できます。アカウントを接続した場合に限り、データは Flyleaf クラウド経由で同期されます。',
      accessTitle: '拡張機能がアクセスするデータ',
      accessLocal:
        '拡張機能は、作成またはインポートしたブックマーク、カテゴリ、検索エンジン、レイアウト、壁紙設定、ウィジェット、メモ、タスクをこの端末内に保存します。',
      accessAccount:
        'ログイン時のメールアドレスとパスワードは Flyleaf ウェブサイトのログインページでのみ入力します。拡張機能がパスワードを読み取ることはありません。認証後、アカウント同期サービスにアクセスするためのセッショントークンを拡張機能内に保存します。',
      accessSync:
        'アカウント同期時、Flyleaf クラウドはアカウント識別子、表示名、ホームページの復元に必要なデータを受け取ります。カスタム画像や動画をアップロードまたは同期すると、そのメディアは Flyleaf クラウドストレージに保存されます。',
      accessPublic:
        '公開ホームページを有効にすると、公開を選択したデータを誰でも閲覧できます。非公開データは公開ホームページに含まれません。公開ホームページを無効にすると、公開アクセスは停止します。',
      accessLocation:
        '天気の位置情報機能を使用すると、ブラウザが最初に位置情報の許可を求めます。座標は地域名を取得するため BigDataCloud の逆ジオコーディングサービスに送信されます。',
      accessLookup:
        'IP 検索では、拡張機能が 60s API から現在の送信元 IP を取得し、現在または手動入力した IP を位置情報解決のため ipwho.is に送信します。電話番号検索ウィジェットは拡張機能に同梱されたオフラインの番号帯データベースを使用するため、電話番号は端末内で解決され、アップロードされません。',
      accessBookmarks:
        'ブラウザのブックマークを読み込む操作を選択して許可した場合に限り、拡張機能はブックマークのタイトル、URL、フォルダ構成を読み取ります。閲覧履歴、開いているタブ、Cookie、その他の閲覧データは読み取りません。ブックマーク権限は Chrome の拡張機能の詳細からいつでも取り消せます。',
      purposeTitle: 'データの利用と共有',
      purpose:
        'ローカルデータは新しいタブページの表示と動作に使用されます。アカウントに関連するデータは、同期、公開ホームページ、利用を選択したメディア機能にのみ使用されます。Flyleaf はこれらのデータを販売せず、広告プロファイルにも使用しません。検索語は選択した検索エンジンに送信され、毎日の情報と壁紙のリクエストはそれぞれのデータサービスに接続します。',
      history:
        '拡張機能は閲覧履歴、開いているタブ、Cookie を読み取らず、関連する URL を自ら開いたり検索したりしない限り、ブックマークの内容を検索エンジンに送信しません。',
      storageTitle: 'データの保存と保持',
      storageLocal:
        'アカウント未使用時、ブックマーク、設定、ウィジェットデータは現在のブラウザ拡張機能のローカルストレージに保存されます。ログイン後、アカウント情報と同期データは Cloudflare 上でホストされる Flyleaf クラウドサービスに保存され、拡張機能トークンはローカルに残ります。拡張機能を削除するか拡張機能データを消去するとローカルコピーが削除されます。ログアウトすると現在の拡張機能セッションは取り消されますが、クラウドのアカウントデータは自動削除されません。',
      bookmarkImport:
        '統合プレビューで選択しなかったブックマークは Flyleaf に書き込まれず、アップロードされません。読み込みを確定したブックマークは既存の仕組みでローカルに保存され、ログイン後は既存のアカウント同期で同期されます。',
      contactBefore:
        '公開ホームページを無効にするか、拡張機能アカウントからログアウトできます。クラウドアカウントデータの取り扱いについては、',
      contactLink: 'Flyleaf の GitHub リポジトリ',
      contactAfter: 'からメンテナーにお問い合わせください。',
      thirdPartyTitle: '第三者サービス',
      thirdParty:
        'アカウント同期とカスタムメディアは、Cloudflare 上でホストされる Flyleaf クラウドサービスが提供します。毎日の情報と現在の IP エンドポイントは api.diaomao.icu を使用します。IP の位置情報解決は ipwho.is、Bing 壁紙は壁紙データサービス、位置情報の地域解決は BigDataCloud が提供します。第三者サービスは、受け取ったリクエスト情報を各社のポリシーに従って処理します。',
      customApi:
        '拡張機能の設定でカスタム 60s API URL を入力し「ドメインを許可」を選択した場合、拡張機能はその API を呼び出すため、該当する単一ドメインの権限のみを要求します。これにより、訪問する他のウェブサイトの内容を読み取ることはありません。',
      securityTitle: 'セキュリティとお問い合わせ',
      security:
        '拡張機能は Chrome Identity を使用して Flyleaf ウェブサイトを開き、アカウント認証を行います。第三者の Cookie には依存しません。アカウント同期には HTTPS を使用します。セッショントークンは拡張機能のローカルにのみ保存され、ログアウトによって取り消せます。ポリシーの更新はこのページで公開します。',
    },
  }

  function matchLocale(tag) {
    var normalized = String(tag || '').trim().replace(/_/g, '-').toLowerCase()
    if (!normalized) return null
    if (
      normalized === 'zh-tw' ||
      normalized === 'zh-hk' ||
      normalized === 'zh-mo' ||
      normalized.indexOf('zh-hant') === 0
    ) {
      return 'zh-TW'
    }
    if (
      normalized === 'zh' ||
      normalized === 'zh-cn' ||
      normalized === 'zh-sg' ||
      normalized.indexOf('zh-hans') === 0 ||
      normalized.indexOf('zh-') === 0
    ) {
      return 'zh-CN'
    }
    if (normalized === 'ja' || normalized.indexOf('ja-') === 0) return 'ja-JP'
    if (normalized === 'en' || normalized.indexOf('en-') === 0) return 'en-US'
    return null
  }

  function browserLocale() {
    var languages = navigator.languages && navigator.languages.length
      ? navigator.languages
      : [navigator.language]
    for (var index = 0; index < languages.length; index += 1) {
      var matched = matchLocale(languages[index])
      if (matched) return matched
    }
    return 'en-US'
  }

  function initialLocale() {
    try {
      var preference = localStorage.getItem(STORAGE_KEY)
      if (preference === 'system') return browserLocale()
      if (supported.indexOf(preference) >= 0) return preference
    } catch {
      // Fall through to the browser language.
    }
    return browserLocale()
  }

  function applyLocale(locale, persist) {
    var messages = copy[locale] || copy['en-US']
    document.documentElement.lang = locale
    document.title = messages.title
    document.querySelectorAll('[data-i18n]').forEach(function (element) {
      var key = element.getAttribute('data-i18n')
      if (key && messages[key]) element.textContent = messages[key]
    })
    document.querySelectorAll('[data-i18n-aria-label]').forEach(function (element) {
      var key = element.getAttribute('data-i18n-aria-label')
      if (key && messages[key]) element.setAttribute('aria-label', messages[key])
    })
    document.querySelectorAll('[data-i18n-content]').forEach(function (element) {
      var key = element.getAttribute('data-i18n-content')
      if (key && messages[key]) element.setAttribute('content', messages[key])
    })
    document.querySelectorAll('[data-locale]').forEach(function (button) {
      button.setAttribute(
        'aria-pressed',
        button.getAttribute('data-locale') === locale ? 'true' : 'false',
      )
    })
    if (persist) {
      try {
        localStorage.setItem(STORAGE_KEY, locale)
      } catch {
        // The selected language still applies for this page view.
      }
    }
  }

  document.querySelectorAll('[data-locale]').forEach(function (button) {
    button.addEventListener('click', function () {
      var locale = button.getAttribute('data-locale')
      if (locale && supported.indexOf(locale) >= 0) applyLocale(locale, true)
    })
  })

  applyLocale(initialLocale(), false)
})()
