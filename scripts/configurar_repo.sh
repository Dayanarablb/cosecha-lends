#!/usr/bin/env bash
# Configura el repo para el flujo: daya/andy -> develop (bot) -> main (manual).
# Requisitos: gh CLI autenticado (gh auth login), eres admin del repo y el repo es PÚBLICO.
# Uso: ./scripts/configurar_repo.sh [owner/repo]
set -euo pipefail
REPO="${1:-$(gh repo view --json nameWithOwner -q .nameWithOwner)}"
echo "Configurando $REPO ..."

# Auto-merge activado. NO borrar ramas al fusionar: daya y andy son ramas permanentes.
gh api -X PATCH "repos/$REPO" \
  -F allow_auto_merge=true \
  -F delete_branch_on_merge=false \
  -F allow_merge_commit=true >/dev/null

# develop: exige el check "ci" y PR (así el auto-merge espera a que pase).
gh api -X PUT "repos/$REPO/branches/develop/protection" --input - >/dev/null <<'JSON'
{
  "required_status_checks": { "strict": false, "contexts": ["ci"] },
  "enforce_admins": false,
  "required_pull_request_reviews": null,
  "restrictions": null
}
JSON

# main: solo por PR y con "ci" en verde. 0 aprobaciones: la fusión la haces tú.
gh api -X PUT "repos/$REPO/branches/main/protection" --input - >/dev/null <<'JSON'
{
  "required_status_checks": { "strict": false, "contexts": ["ci"] },
  "enforce_admins": false,
  "required_pull_request_reviews": { "required_approving_review_count": 0 },
  "restrictions": null
}
JSON

# Permisos de Actions: lectura/escritura y poder activar auto-merge en PRs.
gh api -X PUT "repos/$REPO/actions/permissions/workflow" \
  -f default_workflow_permissions=write \
  -F can_approve_pull_request_reviews=true >/dev/null

echo "Listo: auto-merge, protecciones de develop/main y permisos de Actions configurados en $REPO."
