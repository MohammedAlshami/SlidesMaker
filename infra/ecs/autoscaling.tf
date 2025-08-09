resource "aws_appautoscaling_target" "ecs" {
  service_namespace  = "ecs"
  resource_id        = "service/${aws_ecs_cluster.this.name}/${aws_ecs_service.app.name}"
  scalable_dimension = "ecs:service:DesiredCount"

  min_capacity = var.min_capacity
  max_capacity = var.max_capacity
}

resource "aws_appautoscaling_policy" "ecs_target_tracking" {
  name               = "${var.project_name}-${var.environment}-tt"
  policy_type        = "TargetTrackingScaling"
  service_namespace  = aws_appautoscaling_target.ecs.service_namespace
  resource_id        = aws_appautoscaling_target.ecs.resource_id
  scalable_dimension = aws_appautoscaling_target.ecs.scalable_dimension

  target_tracking_scaling_policy_configuration {
    target_value       = var.target_value
    scale_in_cooldown  = var.scale_in_cooldown
    scale_out_cooldown = var.scale_out_cooldown

    # Traffic-based scaling via ALB RequestCountPerTarget
    dynamic "predefined_metric_specification" {
      for_each = var.autoscaling_metric == "ALBRequestCountPerTarget" ? [1] : []
      content {
        predefined_metric_type = "ALBRequestCountPerTarget"
        resource_label         = "${aws_lb.app.arn_suffix}/${aws_lb_target_group.app.arn_suffix}"
      }
    }

    # CPU/Memory utilization based scaling
    dynamic "predefined_metric_specification" {
      for_each = contains(["CPUUtilization", "MemoryUtilization"], var.autoscaling_metric) ? [1] : []
      content {
        predefined_metric_type = var.autoscaling_metric
      }
    }
  }
}

