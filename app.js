// IIT Madras Grade Tracker Application
class GradeTracker {
    constructor() {
        this.subjects = ['statistics', 'mathematics', 'computational', 'english'];
        this.data = {};
        this.init();
    }

    init() {
        // Initialize data structure
        this.subjects.forEach(subject => {
            this.data[subject] = {
                assignments: new Array(12).fill(0),
                quiz1: 0,
                quiz2: 0,
                final: 0,
                bonus: 0
            };
        });

        this.bindEvents();
        this.showTab('statistics');
        this.updateAllCalculations();
    }

    bindEvents() {
        // Tab switching
        document.querySelectorAll('.tab-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const tabName = e.target.dataset.tab;
                this.showTab(tabName);
            });
        });

        // Assignment inputs
        document.querySelectorAll('.assignment-input').forEach(input => {
            input.addEventListener('input', (e) => {
                const subject = e.target.dataset.subject;
                const week = parseInt(e.target.dataset.week) - 1;
                let value = parseFloat(e.target.value) || 0;
                
                // Ensure value is between 0 and 100
                value = Math.max(0, Math.min(100, value));
                e.target.value = value;
                
                this.data[subject].assignments[week] = value;
                this.updateCalculations(subject);
                this.updateDashboard();
            });
        });

        // Quiz inputs
        document.querySelectorAll('.quiz-input').forEach(input => {
            input.addEventListener('input', (e) => {
                const subject = e.target.dataset.subject;
                const quiz = e.target.dataset.quiz;
                let value = parseFloat(e.target.value) || 0;
                
                // Ensure value is between 0 and 100
                value = Math.max(0, Math.min(100, value));
                e.target.value = value;
                
                this.data[subject][`quiz${quiz}`] = value;
                this.updateCalculations(subject);
                this.updateDashboard();
            });
        });

        // Final exam inputs
        document.querySelectorAll('.final-input').forEach(input => {
            input.addEventListener('input', (e) => {
                const subject = e.target.dataset.subject;
                let value = parseFloat(e.target.value) || 0;
                
                // Ensure value is between 0 and 100
                value = Math.max(0, Math.min(100, value));
                e.target.value = value;
                
                this.data[subject].final = value;
                this.updateCalculations(subject);
                this.updateDashboard();
            });
        });

        // Bonus inputs
        document.querySelectorAll('.bonus-input').forEach(input => {
            input.addEventListener('input', (e) => {
                const subject = e.target.dataset.subject;
                let value = parseFloat(e.target.value) || 0;
                
                // Ensure value is between 0 and 5
                value = Math.max(0, Math.min(5, value));
                e.target.value = value;
                
                this.data[subject].bonus = value;
                this.updateCalculations(subject);
                this.updateDashboard();
            });
        });

        // Clear buttons
        document.querySelectorAll('.clear-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const subject = e.target.dataset.subject;
                this.clearSubjectData(subject);
            });
        });

        // Export and reset buttons
        document.getElementById('export-data')?.addEventListener('click', () => this.exportData());
        document.getElementById('reset-all')?.addEventListener('click', () => this.resetAllData());
    }

    showTab(tabName) {
        // Hide all tab contents
        document.querySelectorAll('.tab-content').forEach(content => {
            content.classList.remove('active');
        });

        // Remove active class from all tab buttons
        document.querySelectorAll('.tab-btn').forEach(btn => {
            btn.classList.remove('active');
        });

        // Show selected tab content
        const targetContent = document.getElementById(tabName);
        const targetBtn = document.querySelector(`[data-tab="${tabName}"]`);

        if (targetContent) targetContent.classList.add('active');
        if (targetBtn) targetBtn.classList.add('active');
    }

    // Calculate best N scores from an array (properly handles edge cases)
    getBestScores(scores, count) {
        // Filter out undefined/null values and ensure all are numbers
        const validScores = scores.filter(score => score !== null && score !== undefined && !isNaN(score));
        
        if (validScores.length === 0) return 0;
        if (validScores.length <= count) {
            // If we have fewer scores than needed, return average of all available scores
            return validScores.reduce((sum, score) => sum + score, 0) / validScores.length;
        }
        
        // Sort in descending order and take the best 'count' scores
        const sortedScores = validScores.slice().sort((a, b) => b - a);
        const bestScores = sortedScores.slice(0, count);
        
        return bestScores.reduce((sum, score) => sum + score, 0) / count;
    }

    // Calculate eligibility for different exams
    calculateEligibility(subject) {
        const assignments = this.data[subject].assignments;
        const quiz1 = this.data[subject].quiz1;
        const quiz2 = this.data[subject].quiz2;

        // Quiz 1 eligibility: Best 3 of first 4 assignments >= 40
        const quiz1Scores = assignments.slice(0, 4);
        const quiz1Avg = this.getBestScores(quiz1Scores, 3);
        const quiz1Eligible = quiz1Avg >= 40;

        // Quiz 2 eligibility: Best 3 of first 8 assignments >= 40
        const quiz2Scores = assignments.slice(0, 8);
        const quiz2Avg = this.getBestScores(quiz2Scores, 3);
        const quiz2Eligible = quiz2Avg >= 40;

        // End Term eligibility: Best 5 of first 7 assignments >= 40 + quiz attendance
        const endTermScores = assignments.slice(0, 7);
        const endTermAvg = this.getBestScores(endTermScores, 5);
        const quizAttended = quiz1 > 0 || quiz2 > 0;
        const endTermEligible = endTermAvg >= 40 && quizAttended;

        return {
            quiz1: { eligible: quiz1Eligible, average: quiz1Avg },
            quiz2: { eligible: quiz2Eligible, average: quiz2Avg },
            endTerm: { eligible: endTermEligible, average: endTermAvg }
        };
    }

    // Calculate target scores for remaining assignments
    calculateTargets(subject) {
        const assignments = this.data[subject].assignments;
        const targets = {};

        // Quiz 1 targets (first 4 assignments) - need best 3 of 4 >= 40
        const quiz1NonZero = assignments.slice(0, 4).filter(score => score > 0);
        const quiz1Remaining = 4 - quiz1NonZero.length;
        
        if (quiz1Remaining > 0) {
            // Calculate what's needed considering we need best 3 of 4 to average >= 40
            const totalNeeded = 40 * 3; // Total points needed from best 3 scores
            const currentScores = assignments.slice(0, 4).slice().sort((a, b) => b - a);
            
            if (quiz1Remaining === 1) {
                // Need to determine what score in remaining assignment could help
                const currentBest2 = currentScores.slice(0, 2).reduce((sum, score) => sum + score, 0);
                const needed = totalNeeded - currentBest2;
                const minNeeded = Math.max(0, needed);
                targets.quiz1 = minNeeded <= 100 ? 
                    `Need at least ${minNeeded.toFixed(1)} in remaining assignment` :
                    'Target not achievable';
            } else {
                // Multiple assignments remaining
                const currentSum = currentScores.reduce((sum, score) => sum + score, 0);
                const avgNeeded = Math.max(0, (totalNeeded - currentSum) / quiz1Remaining);
                targets.quiz1 = avgNeeded <= 100 ?
                    `Need ${avgNeeded.toFixed(1)} average in remaining ${quiz1Remaining} assignments` :
                    'Target not achievable with remaining assignments';
            }
        } else {
            targets.quiz1 = 'All Quiz 1 assignments completed';
        }

        // Quiz 2 targets (first 8 assignments) - need best 3 of 8 >= 40
        const quiz2NonZero = assignments.slice(0, 8).filter(score => score > 0);
        const quiz2Remaining = 8 - quiz2NonZero.length;
        
        if (quiz2Remaining > 0) {
            const totalNeeded = 40 * 3;
            const currentScores = assignments.slice(0, 8).slice().sort((a, b) => b - a);
            const currentBest = Math.min(3, currentScores.length);
            const currentSum = currentScores.slice(0, currentBest).reduce((sum, score) => sum + score, 0);
            const avgNeeded = Math.max(0, (totalNeeded - currentSum) / quiz2Remaining);
            
            targets.quiz2 = avgNeeded <= 100 ?
                `Need ${avgNeeded.toFixed(1)} average in remaining ${quiz2Remaining} assignments` :
                'Target not achievable with remaining assignments';
        } else {
            targets.quiz2 = 'All Quiz 2 assignments completed';
        }

        // End Term targets (first 7 assignments) - need best 5 of 7 >= 40
        const endTermNonZero = assignments.slice(0, 7).filter(score => score > 0);
        const endTermRemaining = 7 - endTermNonZero.length;
        
        if (endTermRemaining > 0) {
            const totalNeeded = 40 * 5;
            const currentScores = assignments.slice(0, 7).slice().sort((a, b) => b - a);
            const currentBest = Math.min(5, currentScores.length);
            const currentSum = currentScores.slice(0, currentBest).reduce((sum, score) => sum + score, 0);
            const avgNeeded = Math.max(0, (totalNeeded - currentSum) / endTermRemaining);
            
            targets.endTerm = avgNeeded <= 100 ?
                `Need ${avgNeeded.toFixed(1)} average in remaining ${endTermRemaining} assignments + quiz attendance` :
                'Target not achievable with remaining assignments';
        } else {
            const quizAttended = this.data[subject].quiz1 > 0 || this.data[subject].quiz2 > 0;
            targets.endTerm = quizAttended ? 
                'All End Term assignments completed' :
                'All assignments completed - need quiz attendance';
        }

        return targets;
    }

    // Calculate final course score
    calculateFinalScore(subject) {
        const data = this.data[subject];
        const assignments = data.assignments;
        
        // GAA: Average of first 10 assignments
        const gaaScores = assignments.slice(0, 10);
        const gaa = gaaScores.reduce((sum, score) => sum + score, 0) / 10;

        // Final score calculation: T = 0.1 × GAA + max(0.6F + 0.2max(Qz1, Qz2), 0.4F + 0.2Qz1 + 0.3Qz2) + Bonus
        const quiz1 = data.quiz1;
        const quiz2 = data.quiz2;
        const finalExam = data.final;
        const bonus = data.bonus;

        const maxQuiz = Math.max(quiz1, quiz2);
        const method1 = 0.6 * finalExam + 0.2 * maxQuiz;
        const method2 = 0.4 * finalExam + 0.2 * quiz1 + 0.3 * quiz2;
        
        const finalScore = 0.1 * gaa + Math.max(method1, method2) + bonus;

        return { finalScore, gaa };
    }

    // Get grade based on score
    getGrade(score) {
        if (score >= 90) return 'S';
        if (score >= 80) return 'A';
        if (score >= 70) return 'B';
        if (score >= 60) return 'C';
        if (score >= 50) return 'D';
        return 'U';
    }

    // Update all calculations for a subject
    updateCalculations(subject) {
        const eligibility = this.calculateEligibility(subject);
        const targets = this.calculateTargets(subject);
        const { finalScore, gaa } = this.calculateFinalScore(subject);
        const grade = this.getGrade(finalScore);

        // Update Quiz 1 status
        const quiz1Status = document.getElementById(`quiz1-status-${subject}`);
        const quiz1Avg = document.getElementById(`quiz1-avg-${subject}`);
        const quiz1Target = document.getElementById(`quiz1-target-${subject}`);

        if (quiz1Status) {
            quiz1Status.textContent = eligibility.quiz1.eligible ? 'ELIGIBLE' : 'NOT ELIGIBLE';
            quiz1Status.className = `status eligibility-status ${eligibility.quiz1.eligible ? 'status--success' : 'status--error'}`;
        }
        if (quiz1Avg) quiz1Avg.textContent = eligibility.quiz1.average.toFixed(2);
        if (quiz1Target) quiz1Target.textContent = targets.quiz1;

        // Update Quiz 2 status
        const quiz2Status = document.getElementById(`quiz2-status-${subject}`);
        const quiz2Avg = document.getElementById(`quiz2-avg-${subject}`);
        const quiz2Target = document.getElementById(`quiz2-target-${subject}`);

        if (quiz2Status) {
            quiz2Status.textContent = eligibility.quiz2.eligible ? 'ELIGIBLE' : 'NOT ELIGIBLE';
            quiz2Status.className = `status eligibility-status ${eligibility.quiz2.eligible ? 'status--success' : 'status--error'}`;
        }
        if (quiz2Avg) quiz2Avg.textContent = eligibility.quiz2.average.toFixed(2);
        if (quiz2Target) quiz2Target.textContent = targets.quiz2;

        // Update End Term status
        const endTermStatus = document.getElementById(`endterm-status-${subject}`);
        const endTermAvg = document.getElementById(`endterm-avg-${subject}`);
        const endTermTarget = document.getElementById(`endterm-target-${subject}`);

        if (endTermStatus) {
            endTermStatus.textContent = eligibility.endTerm.eligible ? 'ELIGIBLE' : 'NOT ELIGIBLE';
            endTermStatus.className = `status eligibility-status ${eligibility.endTerm.eligible ? 'status--success' : 'status--error'}`;
        }
        if (endTermAvg) endTermAvg.textContent = eligibility.endTerm.average.toFixed(2);
        if (endTermTarget) endTermTarget.textContent = targets.endTerm;

        // Update final score and grade
        const finalScoreEl = document.getElementById(`final-score-${subject}`);
        const gaaEl = document.getElementById(`gaa-${subject}`);
        const gradeEl = document.getElementById(`grade-${subject}`);

        if (finalScoreEl) finalScoreEl.textContent = finalScore.toFixed(2);
        if (gaaEl) gaaEl.textContent = gaa.toFixed(2);
        if (gradeEl) gradeEl.textContent = grade;
    }

    // Update dashboard
    updateDashboard() {
        let quiz1Eligible = 0, quiz2Eligible = 0, endTermEligible = 0;
        let totalGrades = 0, gradePoints = 0;

        this.subjects.forEach(subject => {
            const eligibility = this.calculateEligibility(subject);
            const { finalScore } = this.calculateFinalScore(subject);
            const grade = this.getGrade(finalScore);

            if (eligibility.quiz1.eligible) quiz1Eligible++;
            if (eligibility.quiz2.eligible) quiz2Eligible++;
            if (eligibility.endTerm.eligible) endTermEligible++;

            // Update dashboard badges
            const dashQuiz1 = document.getElementById(`dash-quiz1-${subject}`);
            const dashQuiz2 = document.getElementById(`dash-quiz2-${subject}`);
            const dashEndTerm = document.getElementById(`dash-endterm-${subject}`);
            const dashGrade = document.getElementById(`dash-grade-${subject}`);

            if (dashQuiz1) {
                dashQuiz1.textContent = `Q1: ${eligibility.quiz1.eligible ? 'ELIGIBLE' : 'NOT ELIGIBLE'}`;
                dashQuiz1.className = `badge quiz1-badge ${eligibility.quiz1.eligible ? 'status--success' : 'status--error'}`;
            }
            if (dashQuiz2) {
                dashQuiz2.textContent = `Q2: ${eligibility.quiz2.eligible ? 'ELIGIBLE' : 'NOT ELIGIBLE'}`;
                dashQuiz2.className = `badge quiz2-badge ${eligibility.quiz2.eligible ? 'status--success' : 'status--error'}`;
            }
            if (dashEndTerm) {
                dashEndTerm.textContent = `ET: ${eligibility.endTerm.eligible ? 'ELIGIBLE' : 'NOT ELIGIBLE'}`;
                dashEndTerm.className = `badge endterm-badge ${eligibility.endTerm.eligible ? 'status--success' : 'status--error'}`;
            }
            if (dashGrade) {
                dashGrade.textContent = grade;
            }

            // Calculate average grade
            const gradeValue = {'S': 10, 'A': 9, 'B': 8, 'C': 7, 'D': 6, 'U': 0}[grade] || 0;
            gradePoints += gradeValue;
            totalGrades++;
        });

        // Update summary stats
        const quiz1Count = document.getElementById('quiz1-eligible-count');
        const quiz2Count = document.getElementById('quiz2-eligible-count');
        const endTermCount = document.getElementById('endterm-eligible-count');
        const avgGrade = document.getElementById('average-grade');

        if (quiz1Count) quiz1Count.textContent = `${quiz1Eligible}/4`;
        if (quiz2Count) quiz2Count.textContent = `${quiz2Eligible}/4`;
        if (endTermCount) endTermCount.textContent = `${endTermEligible}/4`;

        if (avgGrade && totalGrades > 0) {
            const avgGradeValue = gradePoints / totalGrades;
            if (avgGradeValue >= 9.5) avgGrade.textContent = 'S';
            else if (avgGradeValue >= 8.5) avgGrade.textContent = 'A';
            else if (avgGradeValue >= 7.5) avgGrade.textContent = 'B';
            else if (avgGradeValue >= 6.5) avgGrade.textContent = 'C';
            else if (avgGradeValue >= 5) avgGrade.textContent = 'D';
            else avgGrade.textContent = 'U';
        }
    }

    // Update all calculations for all subjects
    updateAllCalculations() {
        this.subjects.forEach(subject => {
            this.updateCalculations(subject);
        });
        this.updateDashboard();
    }

    // Clear data for a specific subject
    clearSubjectData(subject) {
        if (confirm(`Are you sure you want to clear all data for ${subject}?`)) {
            this.data[subject] = {
                assignments: new Array(12).fill(0),
                quiz1: 0,
                quiz2: 0,
                final: 0,
                bonus: 0
            };

            // Reset form inputs
            document.querySelectorAll(`[data-subject="${subject}"]`).forEach(input => {
                input.value = 0;
            });

            this.updateCalculations(subject);
            this.updateDashboard();
        }
    }

    // Reset all data
    resetAllData() {
        if (confirm('Are you sure you want to reset all data for all subjects? This cannot be undone.')) {
            this.subjects.forEach(subject => {
                this.data[subject] = {
                    assignments: new Array(12).fill(0),
                    quiz1: 0,
                    quiz2: 0,
                    final: 0,
                    bonus: 0
                };

                // Reset form inputs
                document.querySelectorAll(`[data-subject="${subject}"]`).forEach(input => {
                    input.value = 0;
                });
            });

            this.updateAllCalculations();
        }
    }

    // Export data as JSON
    exportData() {
        const exportData = {
            timestamp: new Date().toISOString(),
            subjects: this.data,
            summary: {}
        };

        // Add summary for each subject
        this.subjects.forEach(subject => {
            const eligibility = this.calculateEligibility(subject);
            const { finalScore, gaa } = this.calculateFinalScore(subject);
            const grade = this.getGrade(finalScore);

            exportData.summary[subject] = {
                eligibility,
                finalScore,
                gaa,
                grade
            };
        });

        const dataStr = JSON.stringify(exportData, null, 2);
        const dataBlob = new Blob([dataStr], { type: 'application/json' });
        const url = URL.createObjectURL(dataBlob);

        const link = document.createElement('a');
        link.href = url;
        link.download = `iit_madras_grades_${new Date().toISOString().split('T')[0]}.json`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);

        URL.revokeObjectURL(url);
    }
}

// Initialize the application when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    window.gradeTracker = new GradeTracker();
});