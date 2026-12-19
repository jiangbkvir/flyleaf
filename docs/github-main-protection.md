# GitHub 主分支保护

本仓库使用 GitHub Repository Ruleset 在服务端保护 `main`，并与本地 `.githooks/pre-push` 共同限制发布入口。

## 当前规则

规则集“保护 main 发布分支”作用于 `refs/heads/main`，启用以下约束：

- 禁止删除 `main`。
- 禁止强制推送。
- 非管理员修改 `main` 必须通过 Pull Request，并至少有 1 个审批。
- 推送新提交后撤销旧审批，最近一次推送必须由其他审批人确认。
- 仅仓库管理员角色（Repository role，`actor_id: 5`）可以无条件绕过。

保留管理员绕过是为了兼容仓库所有者手动执行 `./puss.command`：脚本通过 `git push --atomic` 直接更新 `main`、`dev` 与 Tag。普通写权限成员不能直接推送 `main`，修改必须经过带审批的 Pull Request。

## 核对与重建

只读核对当前配置：

```bash
gh api repos/jiangbkvir/flyleaf/rulesets \
  --jq '.[] | {id, name, target, enforcement}'

gh api repos/jiangbkvir/flyleaf/rules/branches/main \
  --jq '.[] | {type, parameters}'
```

如果规则集尚未创建，可在仓库管理员账号已登录 `gh` 时执行：

```bash
gh api --method POST \
  repos/jiangbkvir/flyleaf/rulesets \
  -H 'Accept: application/vnd.github+json' \
  -H 'X-GitHub-Api-Version: 2022-11-28' \
  --input - <<'JSON'
{
  "name": "保护 main 发布分支",
  "target": "branch",
  "enforcement": "active",
  "conditions": {
    "ref_name": {
      "include": ["refs/heads/main"],
      "exclude": []
    }
  },
  "bypass_actors": [
    {
      "actor_id": 5,
      "actor_type": "RepositoryRole",
      "bypass_mode": "always"
    }
  ],
  "rules": [
    { "type": "deletion" },
    { "type": "non_fast_forward" },
    {
      "type": "pull_request",
      "parameters": {
        "dismiss_stale_reviews_on_push": true,
        "require_code_owner_review": false,
        "require_last_push_approval": true,
        "required_approving_review_count": 1,
        "required_review_thread_resolution": false
      }
    }
  ]
}
JSON
```

规则集已存在时不要重复执行创建命令；应在 GitHub 的 `Settings → Rules → Rulesets` 中修改。

## 安全边界

GitHub 只能识别操作所用账号和其仓库角色，无法判断命令是否来自 `./puss.command`，规则集也不能限制“审批通过后由谁点击合并”。因此当前配置会：

- 阻止普通写权限成员直接推送、强推、删除或绕过 PR 修改 `main`；
- 允许持有仓库管理员身份的 `./puss.command` 完成原子发布；
- 在管理员批准 PR 后，仍允许具备写权限的协作者点击合并该 PR；
- 无法阻止管理员本人手工执行 `git push origin main`，也无法区分管理员凭据由人还是 AI 使用。

本仓库通过 AI Coding 规范和本地 `pre-push` 要求管理员个人身份只用于手动发布脚本。若需要在服务端严格保证“只有发布脚本可以修改 `main`”，应为发布流程建立独立 GitHub App 或机器人身份，只赋予该身份绕过规则集的权限，让 `./puss.command` 使用专用凭据；管理员个人凭据和 AI 凭据都不得再绕过 `main` 保护。该模式需要单独管理发布凭据，不属于当前仓库配置。
