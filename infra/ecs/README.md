## ECS Fargate deployment (Flask) with autoscaling

This Terraform config deploys a containerized Flask backend to AWS ECS Fargate behind an Application Load Balancer. It starts simple (1 task) and scales up/down automatically based on traffic or CPU/Memory.

### What it creates
- VPC with public subnets (no NAT, low-cost dev setup)
- Security groups for ALB and ECS tasks
- Application Load Balancer (HTTP 80)
- Target group with health checks (configurable path)
- ECS Cluster, Task Definition, and Service (Fargate)
- CloudWatch Log Group for container logs
- ECR Repository for your image
- Target tracking autoscaling (default: ALBRequestCountPerTarget)

### Prerequisites
- AWS account, credentials configured (optionally via named profile)
- Terraform >= 1.5
- Docker
- AWS CLI

### Quickstart
1) Initialize Terraform
```bash
cd infra/ecs
terraform init
```

2) Create a copy of variables and edit
```bash
copy terraform.tfvars.example terraform.tfvars
```
Edit `terraform.tfvars` to set `project_name`, `environment`, and later `container_image` after you push an image.

3) Apply base infra (this also creates the ECR repo)
```bash
terraform apply
```
Note the outputs, especially `ecr_repository_url` and `alb_dns_name`.

4) Build and push your image to ECR (PowerShell)
```powershell
../../scripts/push_ecr.ps1 -Region "<your-region>" -RepositoryName "<project>-<env>" -ImageTag "v1"
```
Replace `<project>-<env>` with the `aws_ecr_repository` name (default: `slidesmaker-dev`). The script prints the final image URI.

5) Update `terraform.tfvars` with the `container_image` (ECR URI + tag), then redeploy
```bash
terraform apply
```
Your service will register a new task definition revision and deploy the new image.

6) Test your service
Open the `alb_dns_name` output in the browser. Ensure your Flask app listens on the configured `container_port` (default 5000) and health path (`/health`).

### Autoscaling
By default, autoscaling uses `ALBRequestCountPerTarget` with `target_value = 100`. You can switch to `CPUUtilization` or `MemoryUtilization` in `terraform.tfvars`.

Tuning knobs:
- `min_capacity` / `max_capacity`
- `target_value` (e.g., lower to scale earlier)
- `scale_in_cooldown` / `scale_out_cooldown`

### Notes
- This sample places tasks in public subnets for simplicity and cost. For production, place tasks in private subnets and enable NAT, SSL (HTTPS) on ALB, WAF, etc.
- For HTTPS, add an ACM certificate and an HTTPS listener on port 443.
- Ensure your Flask container binds to `0.0.0.0:<port>`.

