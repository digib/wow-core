#!/bin/sh
# The pre-push hook (lefthook.yml's scripts:, use_stdin): no push to main, and WOW.md's check passed on
# what's pushed (.wow/scripts/check.ts --push). A script rather than a command, since lefthook skips a
# command when the push changes no files, as pushing a branch already on the remote to main does.
exec node .wow/scripts/check.ts --push
