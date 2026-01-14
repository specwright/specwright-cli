#!/bin/bash
# ralph-runner-host.sh - Run Ralph from your Mac (outside the sandbox)
#
# This script runs on your Mac and manages the Docker sandbox automatically.
# It will:
# 1. Start/resume the Docker sandbox
# 2. Run Claude Code with Ralph
# 3. Detect rate limits and wait
# 4. Retry automatically until complete
#
# Usage:
#   ./ralph-runner-host.sh              # Run until complete
#   ./ralph-runner-host.sh --phase 1    # Run specific phase
#   ./ralph-runner-host.sh --status     # Check progress without running

set -o pipefail

# ============================================================================
# CONFIGURATION
# ============================================================================

# Project directory (where your files are)
PROJECT_DIR="${PROJECT_DIR:-$(pwd)}"

# How long to wait between retries (in seconds)
RETRY_WAIT_SECONDS=${RETRY_WAIT_SECONDS:-300}  # 5 minutes

# Max retries (0 = unlimited)
MAX_RETRIES=${MAX_RETRIES:-0}

# Log file
LOG_DIR="${PROJECT_DIR}/.ralph-logs"
LOG_FILE="${LOG_DIR}/ralph-$(date +%Y%m%d-%H%M%S).log"

# ============================================================================
# COLORS
# ============================================================================

RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
CYAN='\033[0;36m'
BOLD='\033[1m'
NC='\033[0m'

# ============================================================================
# HELPER FUNCTIONS
# ============================================================================

log() {
    local timestamp=$(date '+%Y-%m-%d %H:%M:%S')
    echo -e "${CYAN}[$timestamp]${NC} $1" | tee -a "$LOG_FILE"
}

log_success() {
    echo -e "${GREEN}✓${NC} $1" | tee -a "$LOG_FILE"
}

log_warning() {
    echo -e "${YELLOW}⚠${NC} $1" | tee -a "$LOG_FILE"
}

log_error() {
    echo -e "${RED}✗${NC} $1" | tee -a "$LOG_FILE"
}

show_banner() {
    echo -e "${BLUE}"
    cat << 'EOF'
╔═══════════════════════════════════════════════════════════════════════╗
║                                                                       ║
║   ██████╗  █████╗ ██╗     ██████╗ ██╗  ██╗                           ║
║   ██╔══██╗██╔══██╗██║     ██╔══██╗██║  ██║                           ║
║   ██████╔╝███████║██║     ██████╔╝███████║                           ║
║   ██╔══██╗██╔══██║██║     ██╔═══╝ ██╔══██║                           ║
║   ██║  ██║██║  ██║███████╗██║     ██║  ██║                           ║
║   ╚═╝  ╚═╝╚═╝  ╚═╝╚══════╝╚═╝     ╚═╝  ╚═╝                           ║
║                                                                       ║
║   Continuous AI Development Loop - Auto-Retry on Rate Limits          ║
║                                                                       ║
╚═══════════════════════════════════════════════════════════════════════╝
EOF
    echo -e "${NC}"
}

check_docker() {
    if ! command -v docker &> /dev/null; then
        log_error "Docker not found. Please install Docker Desktop."
        exit 1
    fi
    
    if ! docker info &> /dev/null; then
        log_error "Docker is not running. Please start Docker Desktop."
        exit 1
    fi
    
    # Check for sandbox plugin
    if ! docker sandbox --help &> /dev/null 2>&1; then
        log_error "Docker sandbox not available."
        echo "Make sure you have Docker Desktop 4.50+ with sandboxes enabled."
        exit 1
    fi
}

check_project_files() {
    cd "$PROJECT_DIR" || exit 1
    
    local required=("PROMPT.md" "SPEC.md" "PROGRESS.md" "CLAUDE.md" "package.json")
    local missing=()
    
    for file in "${required[@]}"; do
        if [ ! -f "$file" ]; then
            missing+=("$file")
        fi
    done
    
    if [ ${#missing[@]} -ne 0 ]; then
        log_error "Missing required files in $PROJECT_DIR:"
        for file in "${missing[@]}"; do
            echo "  - $file"
        done
        exit 1
    fi
}

get_progress() {
    if [ -f "$PROJECT_DIR/PROGRESS.md" ]; then
        local total=$(grep -c "^\- \[" "$PROJECT_DIR/PROGRESS.md" 2>/dev/null || echo "0")
        local done=$(grep -c "^\- \[x\]" "$PROJECT_DIR/PROGRESS.md" 2>/dev/null || echo "0")
        echo "$done/$total"
    else
        echo "0/0"
    fi
}

check_completion() {
    if [ -f "$PROJECT_DIR/PROGRESS.md" ]; then
        if grep -q "BUILD_COMPLETE" "$PROJECT_DIR/PROGRESS.md" 2>/dev/null; then
            echo "BUILD_COMPLETE"
            return 0
        fi
        if grep -q "BLOCKED" "$PROJECT_DIR/PROGRESS.md" 2>/dev/null; then
            echo "BLOCKED"
            return 0
        fi
    fi
    return 1
}

show_status() {
    echo ""
    echo -e "${BOLD}Project Status${NC}"
    echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
    echo "Directory: $PROJECT_DIR"
    echo "Progress:  $(get_progress) tasks"
    
    if [ -f "$PROJECT_DIR/PROGRESS.md" ]; then
        echo ""
        echo -e "${BOLD}Recently Completed:${NC}"
        grep "^\- \[x\]" "$PROJECT_DIR/PROGRESS.md" 2>/dev/null | tail -5 | sed 's/^/  /'
        
        echo ""
        echo -e "${BOLD}Next Up:${NC}"
        grep "^\- \[ \]" "$PROJECT_DIR/PROGRESS.md" 2>/dev/null | head -3 | sed 's/^/  /'
    fi
    
    if [ -f "$PROJECT_DIR/.git/HEAD" ]; then
        echo ""
        echo -e "${BOLD}Last Commit:${NC}"
        cd "$PROJECT_DIR" && git log --oneline -1 2>/dev/null | sed 's/^/  /'
    fi
    
    local completion=$(check_completion)
    if [ -n "$completion" ]; then
        echo ""
        if [ "$completion" = "BUILD_COMPLETE" ]; then
            echo -e "${GREEN}Status: BUILD COMPLETE ✓${NC}"
        elif [ "$completion" = "BLOCKED" ]; then
            echo -e "${RED}Status: BLOCKED - check BLOCKERS.md${NC}"
        fi
    else
        echo ""
        echo -e "${YELLOW}Status: In Progress${NC}"
    fi
    echo ""
}

wait_with_countdown() {
    local seconds=$1
    
    while [ $seconds -gt 0 ]; do
        local mins=$((seconds / 60))
        local secs=$((seconds % 60))
        printf "\r${YELLOW}⏳ Rate limited. Retrying in %02d:%02d...${NC}  " $mins $secs
        sleep 1
        ((seconds--))
    done
    printf "\r%-60s\r" " "
}

run_ralph_in_sandbox() {
    local phase=$1
    local prompt=""
    local max_iterations=300
    
    if [ -n "$phase" ]; then
        prompt="AUTONOMOUS MODE - NO QUESTIONS. Find first incomplete task in Phase $phase of PROMPT.md. Execute it. Mark complete. Commit. Next task. Repeat. No menus. No confirmations. If uncertain, decide and proceed. Output <promise>PHASE${phase}_COMPLETE</promise> when Phase $phase done."
        max_iterations=50
    else
        prompt="AUTONOMOUS MODE - NO QUESTIONS, NO MENUS, NO OPTIONS. You are in an unattended loop. Read PROMPT.md and SPEC.md. Find the first task marked '- [ ]'. Execute it completely. Mark it '- [x]'. Update PROGRESS.md. Run 'pnpm typecheck && pnpm lint && pnpm test'. Commit with descriptive message. Move to next incomplete task. Repeat until all tasks done. DO NOT ask what to do. DO NOT present options. DO NOT wait for input. If uncertain, make a decision and proceed. If blocked, document in BLOCKERS.md and skip to next task. Output <promise>BUILD_COMPLETE</promise> when finished."
    fi
    
    log "Launching Docker sandbox with Ralph loop..."
    
    # The magic command - runs claude in sandbox with ralph
    # NOTE: Using namespaced command /ralph-loop:ralph-loop
    cd "$PROJECT_DIR"
    
    docker sandbox run claude -- \
        --dangerously-skip-permissions \
        -p "/ralph-loop:ralph-loop \"$prompt\" --max-iterations $max_iterations" \
        2>&1 | tee -a "$LOG_FILE"
    
    return ${PIPESTATUS[0]}
}

# ============================================================================
# MAIN
# ============================================================================

main() {
    local phase=""
    local status_only=false
    
    # Parse args
    while [[ $# -gt 0 ]]; do
        case $1 in
            --phase)
                phase="$2"
                shift 2
                ;;
            --status)
                status_only=true
                shift
                ;;
            --retry-wait)
                RETRY_WAIT_SECONDS="$2"
                shift 2
                ;;
            --project-dir)
                PROJECT_DIR="$2"
                shift 2
                ;;
            --help|-h)
                echo "Usage: $0 [options]"
                echo ""
                echo "Options:"
                echo "  --phase N        Run specific phase only (1-9)"
                echo "  --status         Show progress without running"
                echo "  --retry-wait S   Seconds to wait on rate limit (default: 300)"
                echo "  --project-dir D  Project directory (default: current)"
                echo "  --help           Show this help"
                echo ""
                echo "Environment variables:"
                echo "  PROJECT_DIR         Project directory"
                echo "  RETRY_WAIT_SECONDS  Wait time between retries"
                echo "  MAX_RETRIES         Max retries (0 = unlimited)"
                exit 0
                ;;
            *)
                log_error "Unknown option: $1"
                exit 1
                ;;
        esac
    done
    
    # Status only mode
    if [ "$status_only" = true ]; then
        check_project_files
        show_status
        exit 0
    fi
    
    # Full run
    show_banner
    
    # Setup
    mkdir -p "$LOG_DIR"
    log "Project: $PROJECT_DIR"
    log "Log file: $LOG_FILE"
    
    # Checks
    check_docker
    check_project_files
    
    # Check if already complete
    local completion=$(check_completion)
    if [ "$completion" = "BUILD_COMPLETE" ]; then
        log_success "Build already complete!"
        show_status
        exit 0
    elif [ "$completion" = "BLOCKED" ]; then
        log_error "Build is blocked. Check BLOCKERS.md"
        exit 1
    fi
    
    # Main loop
    local retry_count=0
    
    echo ""
    log "Starting Ralph loop..."
    log "Progress: $(get_progress) tasks"
    echo ""
    
    while true; do
        log "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
        log "Attempt #$((retry_count + 1))"
        
        # Run it
        run_ralph_in_sandbox "$phase"
        local exit_code=$?
        
        # Check completion
        completion=$(check_completion)
        
        if [ "$completion" = "BUILD_COMPLETE" ]; then
            echo ""
            echo -e "${GREEN}"
            echo "╔═══════════════════════════════════════════╗"
            echo "║         BUILD COMPLETE! 🎉                ║"
            echo "╚═══════════════════════════════════════════╝"
            echo -e "${NC}"
            log "Total attempts: $((retry_count + 1))"
            show_status
            exit 0
        elif [ "$completion" = "BLOCKED" ]; then
            log_error "Build blocked. Check BLOCKERS.md"
            exit 1
        fi
        
        # Not complete - retry
        ((retry_count++))
        
        if [ "$MAX_RETRIES" -gt 0 ] && [ "$retry_count" -ge "$MAX_RETRIES" ]; then
            log_error "Max retries reached."
            exit 1
        fi
        
        log ""
        log "Progress: $(get_progress) tasks"
        log_warning "Rate limited or iteration limit reached."
        log "Waiting $RETRY_WAIT_SECONDS seconds..."
        
        wait_with_countdown $RETRY_WAIT_SECONDS
        
        log "Resuming..."
        echo ""
    done
}

main "$@"