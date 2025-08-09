param(
  [string]$Region = "us-east-1",
  [string]$Profile = $null,
  [Parameter(Mandatory = $true)][string]$RepositoryName,
  [string]$ImageTag = "latest",
  [string]$DockerfilePath = "Dockerfile",
  [string]$Context = "."
)

function ExecOrThrow($cmd) {
  Write-Host "Running: $cmd"
  $output = Invoke-Expression $cmd
  if ($LASTEXITCODE -ne 0) { throw "Command failed: $cmd" }
  return $output
}

if ($Profile) {
  $profileArg = " --profile $Profile"
} else {
  $profileArg = ""
}

# Get account ID
$accountId = (aws sts get-caller-identity --query Account --output text --region $Region $profileArg).Trim()
if (-not $accountId) { throw "Failed to get AWS account Id." }

# Ensure repo exists or create it
$repoUri = (aws ecr describe-repositories --repository-names $RepositoryName --query 'repositories[0].repositoryUri' --output text --region $Region $profileArg) 2>$null
if (-not $repoUri -or $repoUri -eq 'None') {
  Write-Host "ECR repository not found. Creating: $RepositoryName"
  $repoCreateJson = aws ecr create-repository --repository-name $RepositoryName --region $Region $profileArg | Out-String
  $repoUri = (echo $repoCreateJson | ConvertFrom-Json).repository.repositoryUri
}

Write-Host "ECR repo URI: $repoUri"

# Login to ECR
aws ecr get-login-password --region $Region $profileArg | docker login --username AWS --password-stdin "$accountId.dkr.ecr.$Region.amazonaws.com"
if ($LASTEXITCODE -ne 0) { throw "Docker login failed." }

$localTag = "$RepositoryName:$ImageTag"
$remoteTag = "$repoUri:$ImageTag"

# Build
ExecOrThrow "docker build -t $localTag -f $DockerfilePath $Context"

# Tag
ExecOrThrow "docker tag $localTag $remoteTag"

# Push
ExecOrThrow "docker push $remoteTag"

Write-Host "Image pushed: $remoteTag"
Write-Host "Set this in infra/ecs/terraform.tfvars: container_image = '$remoteTag'"

