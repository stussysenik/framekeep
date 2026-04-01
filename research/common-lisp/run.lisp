(require "asdf")

(let* ((base (make-pathname
               :name nil
               :type nil
               :defaults (or *load-truename* *default-pathname-defaults*))))
  (load (merge-pathnames "package.lisp" base))
  (load (merge-pathnames "framekeep-research.lisp" base))
  (funcall (find-symbol "MAIN" "FRAMEKEEP-RESEARCH")
           (uiop:command-line-arguments)))
