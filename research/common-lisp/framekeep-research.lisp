(in-package #:framekeep-research)

(defun main (&optional (args '()))
  (let ((dataset-path (first args)))
    (unless dataset-path
      (format *error-output* "usage: sbcl --script research/common-lisp/run.lisp <artifact.sexp>~%")
      (uiop:quit 1))
    (print-summary (read-dataset dataset-path))))

(defun read-dataset (path)
  (with-open-file (stream path :direction :input)
    (read stream nil nil)))

(defun print-summary (dataset)
  (let* ((artifact-id (plist-value dataset :artifact-id))
         (scene (plist-value dataset :scene))
         (metrics (plist-value dataset :metrics))
         (proof (plist-value dataset :proof))
         (inspection (plist-value dataset :inspection))
         (tail-pressure (tail-pressure-ratio metrics))
         (warm-drift (warm-drift-ratio metrics))
         (stage-lines (dominant-stage-lines metrics))
         (failing-lines (failing-check-lines proof))
         (inspection-lines (inspection-lines inspection)))
    (format t "Framekeep Research Summary~%")
    (format t "Artifact: ~A~%" artifact-id)
    (format t "Scene: ~A [~A]~%"
            (plist-value scene :name)
            (plist-value scene :benchmark-tag))
    (format t "Proof: ~A~%"
            (status-label (plist-value proof :status)))
    (format t "Tail Pressure (p99/p50): ~,3F~%" tail-pressure)
    (format t "Warm Drift Ratio: ~,3F~%" warm-drift)
    (format t "Primary Metrics: p50 ~,3Fms | p95 ~,3Fms | p99 ~,3Fms | stdev ~,3Fms~%"
            (as-float (plist-value metrics :p50-frame-ms))
            (as-float (plist-value metrics :p95-frame-ms))
            (as-float (plist-value metrics :p99-frame-ms))
            (as-float (plist-value metrics :standard-deviation-ms)))
    (format t "~%Dominant Stages~%")
    (dolist (line stage-lines)
      (format t "  ~A~%" line))
    (format t "~%Failing Checks~%")
    (if failing-lines
        (dolist (line failing-lines)
          (format t "  ~A~%" line))
        (format t "  none~%"))
    (format t "~%Inspection Findings~%")
    (if inspection-lines
        (dolist (line inspection-lines)
          (format t "  ~A~%" line))
        (format t "  none~%"))))

(defun dominant-stage-lines (metrics)
  (let ((stages (copy-list (plist-value metrics :stage-summaries))))
    (setf stages
          (sort stages
                #'>
                :key (lambda (stage)
                       (let ((budget (plist-value stage :budget-ms))
                             (p95 (plist-value stage :p95-ms)))
                         (if budget
                             (/ (as-float p95) (max 0.001 (as-float budget)))
                             (as-float p95))))))
    (mapcar #'stage-line (subseq stages 0 (min 3 (length stages))))))

(defun stage-line (stage)
  (let ((name (plist-value stage :name))
        (mean (plist-value stage :mean-ms))
        (p95 (plist-value stage :p95-ms))
        (budget (plist-value stage :budget-ms)))
    (if budget
        (format nil "~A mean ~,3Fms | p95 ~,3Fms | budget ~,3Fms | stress ~,3F"
                name
                (as-float mean)
                (as-float p95)
                (as-float budget)
                (/ (as-float p95) (max 0.001 (as-float budget))))
        (format nil "~A mean ~,3Fms | p95 ~,3Fms"
                name
                (as-float mean)
                (as-float p95)))))

(defun failing-check-lines (proof)
  (loop for check in (plist-value proof :checks)
        when (string= (string-downcase (princ-to-string (plist-value check :status))) "fail")
          collect (plist-value check :message)))

(defun inspection-lines (inspection)
  (loop for finding in (plist-value inspection :findings)
        collect (format nil "~A ~A"
                        (status-label (plist-value finding :severity))
                        (plist-value finding :message))))

(defun tail-pressure-ratio (metrics)
  (/ (as-float (plist-value metrics :p99-frame-ms))
     (max 0.001 (as-float (plist-value metrics :p50-frame-ms)))))

(defun warm-drift-ratio (metrics)
  (/ (as-float (or (plist-value metrics :warm-cold-delta-ms) 0.0))
     (max 0.001 (as-float (plist-value metrics :p50-frame-ms)))))

(defun plist-value (plist key)
  (getf plist key))

(defun as-float (value)
  (float (or value 0.0) 1.0d0))

(defun status-label (value)
  (string-upcase
   (typecase value
     (symbol (symbol-name value))
     (string value)
     (t (princ-to-string value)))))
