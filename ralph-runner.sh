#!/bin/bash
# ralph-runner.sh - Continuous Ralph loop runner with automatic retry on rate limits
#
# Usage:
#   ./ralph-runner.sh              # Run with defaults
#   ./ralph-runner.sh --phase 1    # Run specific phase only
#   ./ralph-runner.sh --background # Run in background with tmux
#
# This script will:
# 1. Run the Ralph loop via Claude Code
# 2. Detect rate limit exits
# 3. Wait and retry automatically
# 4. Continue until BUILD_COMPLETE or manual stop

set -o pipefail

# ============================================================================
# CONFIGURATION
# ============================================================================

# How long to wait between retries (in seconds)
RETRY_WAIT_SECONDS=${RETRY_WAIT_SECONDS:-300}  # 5 minutes default

# How often to check if we can resume (in seconds)
CHECK_INTERVAL=${CHECK_INTERVAL:-60}  # 1 minute

# Max total retries before giving up (0 = unlimited)
MAX_RETRIES=${MAX_RETRIES:-0}

# Log file location
LOG_DIR="${LOG_DIR:-.ralph-logs}"
LOG_FILE="${LOG_DIR}/ralph-$(date +%Y%m%d-%H%M%S).log"

# Completion markers to look for
COMPLETION_MARKERS=(
    "BUILD_COMPLETE"
    "PHASE1_COMPLETE"
    "PHASE2_COMPLETE"
    "PHASE3_COMPLETE"
    "PHASE4_COMPLETE"
    "PHASE5_COMPLETE"
    "PHASE6_COMPLETE"
    "PHASE7_COMPLETE"
    "PHASE8_COMPLETE"
    "PHASE9_COMPLETE"
    "BLOCKED"
)

# ============================================================================
# COLORS AND FORMATTING
# ============================================================================

RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
CYAN='\033[0;36m'
NC='\033[0m' # No Color

# ============================================================================
# HELPER FUNCTIONS
# ============================================================================

log() {
    local timestamp=$(date '+%Y-%m-%d %H:%M:%S')
    echo -e "${CYAN}[$timestamp]${NC} $1" | tee -a "$LOG_FILE"
}

log_success() {
    local timestamp=$(date '+%Y-%m-%d %H:%M:%S')
    echo -e "${CYAN}[$timestamp]${NC} ${GREEN}✓${NC} $1" | tee -a "$LOG_FILE"
}

log_warning() {
    local timestamp=$(date '+%Y-%m-%d %H:%M:%S')
    echo -e "${CYAN}[$timestamp]${NC} ${YELLOW}⚠${NC} $1" | tee -a "$LOG_FILE"
}

log_error() {
    local timestamp=$(date '+%Y-%m-%d %H:%M:%S')
    echo -e "${CYAN}[$timestamp]${NC} ${RED}✗${NC} $1" | tee -a "$LOG_FILE"
}

show_banner() {
    echo -e "${BLUE}"
    echo "╔═══════════════════════════════════════════════════════════════╗"
    echo "║                    RALPH LOOP RUNNER                          ║"
    echo "║         Continuous AI Development with Auto-Retry             ║"
    echo "╚═══════════════════════════════════════════════════════════════╝"
    echo -e "${NC}"
}

check_dependencies() {
    local missing=()
    
    if ! command -v claude &> /dev/null; then
        missing+=("claude (Claude Code CLI)")
    fi
    
    if ! command -v git &> /dev/null; then
        missing+=("git")
    fi
    
    if [ ${#missing[@]} -ne 0 ]; then
        log_error "Missing dependencies:"
        for dep in "${missing[@]}"; do
            echo "  - $dep"
        done
        echo ""
        echo "Make sure you're running this inside a Docker sandbox:"
        echo "  docker sandbox run claude"
        exit 1
    fi
}

check_project_files() {
    local required_files=("PROMPT.md" "SPEC.md" "PROGRESS.md" "CLAUDE.md")
    local missing=()
    
    for file in "${required_files[@]}"; do
        if [ ! -f "$file" ]; then
            missing+=("$file")
        fi
    done
    
    if [ ${#missing[@]} -ne 0 ]; then
        log_error "Missing required files:"
        for file in "${missing[@]}"; do
            echo "  - $file"
        done
        exit 1
    fi
}

check_completion() {
    # Check PROGRESS.md for completion markers
    if [ -f "PROGRESS.md" ]; then
        for marker in "${COMPLETION_MARKERS[@]}"; do
            if grep -q "$marker" "PROGRESS.md" 2>/dev/null; then
                echo "$marker"
                return 0
            fi
        done
    fi
    
    # Check git log for completion commits
    if git log --oneline -1 2>/dev/null | grep -q "BUILD_COMPLETE"; then
        echo "BUILD_COMPLETE"
        return 0
    fi
    
    return 1
}

get_progress_summary() {
    if [ -f "PROGRESS.md" ]; then
        local total=$(grep -c "^\- \[" "PROGRESS.md" 2>/dev/null || echo "0")
        local done=$(grep -c "^\- \[x\]" "PROGRESS.md" 2>/dev/null || echo "0")
        echo "$done/$total tasks"
    else
        echo "unknown"
    fi
}

get_last_commit() {
    git log --oneline -1 2>/dev/null || echo "no commits"
}

wait_with_countdown() {
    local seconds=$1
    local message=$2
    
    while [ $seconds -gt 0 ]; do
        printf "\r${YELLOW}%s${NC} Retrying in %02d:%02d..." "$message" $((seconds/60)) $((seconds%60))
        sleep 1
        ((seconds--))
    done
    printf "\r%-80s\r" " "  # Clear line
}

run_claude_ralph() {
    local phase=$1
    local prompt=""
    local completion_promise=""
    local max_iterations=300
    
    if [ -n "$phase" ]; then
        prompt="Read PROMPT.md, CLAUDE.md, and SPEC.md. Complete Phase $phase tasks only. Update PROGRESS.md after each task. Commit after each task. Run pnpm typecheck, pnpm lint, pnpm test - only mark complete if all pass. Output <promise>PHASE${phase}_COMPLETE</promise> when Phase $phase is done."
        completion_promise="PHASE${phase}_COMPLETE"
        max_iterations=50
    else
        prompt="Read PROMPT.md, CLAUDE.md, and SPEC.md thoroughly. Work through all tasks in PROMPT.md sequentially. Update PROGRESS.md after each task. Commit after each task with descriptive message. Run pnpm typecheck, pnpm lint, and pnpm test after each task - only mark complete if all pass. If stuck for 3+ iterations, document in BLOCKERS.md and skip to next non-dependent task. Output <promise>BUILD_COMPLETE</promise> when all phases done."
        completion_promise="BUILD_COMPLETE"
    fi
    
    log "Starting Claude Code with Ralph loop..."
    log "Max iterations: $max_iterations"
    log "Completion marker: $completion_promise"
    
    # Run claude with the ralph loop
    # Using --dangerously-skip-permissions since we're in a sandbox
    claude --dangerously-skip-permissions -p "/ralph-loop \"$prompt\" --max-iterations $max_iterations --completion-promise \"$completion_promise\"" 2>&1 | tee -a "$LOG_FILE"
    
    return ${PIPESTATUS[0]}
}

# ============================================================================
# MAIN SCRIPT
# ============================================================================

main() {
    local phase=""
    local background=false
    
    # Parse arguments
    while [[ $# -gt 0 ]]; do
        case $1 in
            --phase)
                phase="$2"
                shift 2
                ;;
            --background)
                background=true
                shift
                ;;
            --retry-wait)
                RETRY_WAIT_SECONDS="$2"
                shift 2
                ;;
            --help)
                echo "Usage: $0 [options]"
                echo ""
                echo "Options:"
                echo "  --phase N       Run specific phase only (1-9)"
                echo "  --background    Run in tmux session"
                echo "  --retry-wait S  Seconds to wait between retries (default: 300)"
                echo "  --help          Show this help"
                exit 0
                ;;
            *)
                log_error "Unknown option: $1"
                exit 1
                ;;
        esac
    done
    
    # Run in background if requested
    if [ "$background" = true ]; then
        if ! command -v tmux &> /dev/null; then
            log_error "tmux not available. Running in foreground instead."
        else
            log "Starting in background tmux session 'ralph'..."
            tmux new-session -d -s ralph "$0 --phase '$phase'"
            echo ""
            echo "Ralph is running in background. To attach:"
            echo "  tmux attach -t ralph"
            echo ""
            echo "To check status:"
            echo "  cat PROGRESS.md"
            echo "  tail -f $LOG_FILE"
            exit 0
        fi
    fi
    
    show_banner
    
    # Setup
    mkdir -p "$LOG_DIR"
    log "Log file: $LOG_FILE"
    
    # Check environment
    check_dependencies
    check_project_files
    
    # Check if already complete
    local existing_completion=$(check_completion)
    if [ -n "$existing_completion" ]; then
        if [ "$existing_completion" = "BUILD_COMPLETE" ]; then
            log_success "Build already complete!"
            exit 0
        elif [ "$existing_completion" = "BLOCKED" ]; then
            log_warning "Build is blocked. Check BLOCKERS.md"
            exit 1
        else
            log "Found completion marker: $existing_completion"
            log "Continuing from where we left off..."
        fi
    fi
    
    # Main retry loop
    local retry_count=0
    local consecutive_failures=0
    
    while true; do
        log "═══════════════════════════════════════════════════════════════"
        log "Attempt #$((retry_count + 1))"
        log "Progress: $(get_progress_summary)"
        log "Last commit: $(get_last_commit)"
        log "═══════════════════════════════════════════════════════════════"
        
        # Run Claude with Ralph
        run_claude_ralph "$phase"
        local exit_code=$?
        
        # Check what happened
        local completion=$(check_completion)
        
        if [ -n "$completion" ]; then
            if [ "$completion" = "BUILD_COMPLETE" ] || [ "$completion" = "PHASE${phase}_COMPLETE" ]; then
                echo ""
                log_success "════════════════════════════════════════════"
                log_success "   BUILD COMPLETE! 🎉"
                log_success "════════════════════════════════════════════"
                log "Final progress: $(get_progress_summary)"
                log "Total attempts: $((retry_count + 1))"
                log "Log file: $LOG_FILE"
                exit 0
            elif [ "$completion" = "BLOCKED" ]; then
                log_error "Build is blocked. Check BLOCKERS.md for details."
                exit 1
            fi
        fi
        
        # Increment retry count
        ((retry_count++))
        
        # Check max retries
        if [ "$MAX_RETRIES" -gt 0 ] && [ "$retry_count" -ge "$MAX_RETRIES" ]; then
            log_error "Max retries ($MAX_RETRIES) reached. Giving up."
            log "Progress: $(get_progress_summary)"
            exit 1
        fi
        
        # Handle different exit scenarios
        if [ $exit_code -eq 0 ]; then
            # Clean exit but not complete - might be iteration limit
            log_warning "Claude exited cleanly but build not complete."
            log "This usually means iteration limit was reached."
            consecutive_failures=0
        else
            # Non-zero exit - likely rate limit or error
            ((consecutive_failures++))
            
            if [ $consecutive_failures -ge 5 ]; then
                log_error "5 consecutive failures. Something might be wrong."
                log "Check the log file: $LOG_FILE"
                log "Waiting longer before retry..."
                wait_with_countdown $((RETRY_WAIT_SECONDS * 2)) "Multiple failures."
                consecutive_failures=0
            fi
            
            log_warning "Claude exited with code $exit_code"
            log "This is likely a rate limit. Will retry after waiting."
        fi
        
        # Wait before retry
        log ""
        log "Progress so far: $(get_progress_summary)"
        log "Waiting $RETRY_WAIT_SECONDS seconds before retry..."
        log "(Rate limits typically reset every 5-15 minutes)"
        log ""
        
        wait_with_countdown $RETRY_WAIT_SECONDS "Rate limited."
        
        log ""
        log "Resuming..."
    done
}

# Run main
main "$@"
