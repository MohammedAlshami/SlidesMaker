import asyncio
import logging
import time
from typing import Optional
from flask import current_app
from .models.job_queue import JobQueue, JobType, JobStatus
from .ai_agents.chatbot import ChatbotAgent
from .ai_agents.research import ResearchAgent
from .ai_agents.presentation_generator import PresentationGeneratorAgent

class JobProcessor:
    """Job processor to handle queued research and presentation generation jobs"""
    
    def __init__(self, app=None):
        self.logger = logging.getLogger("job_processor")
        self.running = False
        self.app = app
        self.agents = {}
    
    def _init_agents(self):
        """Initialize agents with proper app context"""
        if not self.agents:
            self.agents = {
                JobType.RESEARCH: ResearchAgent(),
                JobType.PRESENTATION_GENERATION: PresentationGeneratorAgent()
            }
    
    async def start(self):
        """Start the job processor"""
        self.running = True
        self.logger.info("Job processor started")
        
        while self.running:
            try:
                # Process pending jobs
                self.logger.debug("Checking for pending jobs...")
                await self._process_pending_jobs()
                
                # Wait before checking for new jobs
                await asyncio.sleep(5)
                
            except Exception as e:
                self.logger.error(f"Error in job processor: {e}")
                await asyncio.sleep(10)
    
    def stop(self):
        """Stop the job processor"""
        self.running = False
        self.logger.info("Job processor stopped")
    
    async def _process_pending_jobs(self):
        """Process all pending jobs"""
        try:
            # Use app context if available
            if self.app:
                with self.app.app_context():
                    # Get pending jobs
                    pending_jobs = JobQueue.find_pending_jobs(limit=5)
                    
                    if not pending_jobs:
                        self.logger.debug("No pending jobs found")
                        return
                    
                    self.logger.info(f"Found {len(pending_jobs)} pending jobs")
                    
                    # Process jobs sequentially
                    for job in pending_jobs:
                        try:
                            self.logger.info(f"Starting to process job {job.job_id} of type {job.job_type}")
                            await self._process_job(job)
                            self.logger.info(f"Successfully completed job {job.job_id}")
                        except Exception as e:
                            self.logger.error(f"Error processing job {job.job_id}: {e}")
                            job.mark_failed(str(e))
                        
                        # Small delay between jobs
                        await asyncio.sleep(1)
            else:
                # Fallback: try to get current_app
                try:
                    # Get pending jobs
                    pending_jobs = JobQueue.find_pending_jobs(limit=5)
                    
                    if not pending_jobs:
                        return
                    
                    self.logger.info(f"Found {len(pending_jobs)} pending jobs")
                    
                    # Process jobs sequentially
                    for job in pending_jobs:
                        try:
                            await self._process_job(job)
                        except Exception as e:
                            self.logger.error(f"Error processing job {job.job_id}: {e}")
                            job.mark_failed(str(e))
                        
                        # Small delay between jobs
                        await asyncio.sleep(1)
                except Exception as e:
                    self.logger.error(f"Error accessing Flask app context: {e}")
                    return
                
        except Exception as e:
            self.logger.error(f"Error processing pending jobs: {e}")
    
    async def _process_job(self, job: JobQueue):
        """Process a single job"""
        self.logger.info(f"Processing job {job.job_id} of type {job.job_type}")
        
        # Mark job as in progress
        job.mark_in_progress()
        
        try:
            # Initialize agents if needed
            self._init_agents()
            
            # Get the appropriate agent
            agent = self.agents.get(job.job_type)
            if not agent:
                raise ValueError(f"No agent found for job type {job.job_type}")
            
            # Process the job
            result = await agent.process(job.input_data)
            
            if result.get('error'):
                raise Exception(result['error'])
            
            # Mark job as completed
            job.mark_completed(result)
            self.logger.info(f"Job {job.job_id} completed successfully")
            
        except Exception as e:
            self.logger.error(f"Job {job.job_id} failed: {e}")
            job.mark_failed(str(e))
            raise
    
    async def process_job_sync(self, job_id: str) -> Optional[dict]:
        """Process a specific job synchronously (for testing/debugging)"""
        try:
            job = JobQueue.find_one(job_id)
            if not job:
                raise ValueError(f"Job {job_id} not found")
            
            await self._process_job(job)
            return job.result
            
        except Exception as e:
            self.logger.error(f"Error processing job {job_id}: {e}")
            return None

# Global job processor instance
job_processor = JobProcessor()

def start_job_processor(app=None):
    """Start the job processor in a background thread"""
    import threading
    
    # Create job processor with app context
    global job_processor
    job_processor = JobProcessor(app)
    
    def run_processor():
        loop = asyncio.new_event_loop()
        asyncio.set_event_loop(loop)
        loop.run_until_complete(job_processor.start())
    
    thread = threading.Thread(target=run_processor, daemon=True)
    thread.start()
    return thread 