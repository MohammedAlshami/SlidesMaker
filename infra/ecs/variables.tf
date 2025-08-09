variable "aws_region" {
  description = "AWS region to deploy into"
  type        = string
  default     = "us-east-1"
}

variable "aws_profile" {
  description = "Optional named AWS CLI profile"
  type        = string
  default     = null
}

variable "project_name" {
  description = "Project name prefix for resource naming"
  type        = string
  default     = "slidesmaker"
}

variable "environment" {
  description = "Environment name (e.g., dev, staging, prod)"
  type        = string
  default     = "dev"
}

variable "vpc_cidr" {
  description = "CIDR block for the VPC"
  type        = string
  default     = "10.0.0.0/16"
}

variable "public_subnets" {
  description = "Public subnets CIDR blocks (2 or more)"
  type        = list(string)
  default     = ["10.0.1.0/24", "10.0.2.0/24"]
}

variable "deploy_tasks_in_public_subnets" {
  description = "If true, place ECS tasks in public subnets with public IPs (simpler, cheaper). If false, you must provide private subnets and NAT."
  type        = bool
  default     = true
}

variable "container_image" {
  description = "Full image URI for the container (e.g., <account>.dkr.ecr.<region>.amazonaws.com/<repo>:<tag>)"
  type        = string
}

variable "container_port" {
  description = "Container port exposed by Flask app"
  type        = number
  default     = 5000
}

variable "health_check_path" {
  description = "ALB target group health check path"
  type        = string
  default     = "/health"
}

variable "cpu" {
  description = "Task CPU units (e.g., 256, 512, 1024)"
  type        = number
  default     = 256
}

variable "memory" {
  description = "Task memory (MiB) (e.g., 512, 1024, 2048)"
  type        = number
  default     = 512
}

variable "desired_count" {
  description = "Initial desired number of tasks"
  type        = number
  default     = 1
}

variable "min_capacity" {
  description = "Minimum tasks for autoscaling"
  type        = number
  default     = 1
}

variable "max_capacity" {
  description = "Maximum tasks for autoscaling"
  type        = number
  default     = 4
}

variable "autoscaling_metric" {
  description = "Target tracking metric: one of ALBRequestCountPerTarget, CPUUtilization, MemoryUtilization"
  type        = string
  default     = "ALBRequestCountPerTarget"

  validation {
    condition     = contains(["ALBRequestCountPerTarget", "CPUUtilization", "MemoryUtilization"], var.autoscaling_metric)
    error_message = "autoscaling_metric must be ALBRequestCountPerTarget, CPUUtilization, or MemoryUtilization."
  }
}

variable "target_value" {
  description = "Target value for target tracking policy (e.g., 100 requests/target, 50 CPU)"
  type        = number
  default     = 100
}

variable "scale_in_cooldown" {
  description = "Seconds before another scale in activity can start"
  type        = number
  default     = 60
}

variable "scale_out_cooldown" {
  description = "Seconds before another scale out activity can start"
  type        = number
  default     = 60
}

variable "environment_variables" {
  description = "Environment variables to inject into the container"
  type        = map(string)
  default     = {}
}

