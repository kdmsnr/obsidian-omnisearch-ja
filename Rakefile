# frozen_string_literal: true

require 'json'
require 'open3'
require 'tmpdir'

PLUGIN_FILES = %w[main.js styles.css manifest.json].freeze
UPSTREAM_URL = 'https://github.com/scambier/obsidian-omnisearch.git'

def git(*args)
  output, status = Open3.capture2('git', *args)
  abort "git #{args.first} に失敗しました。" unless status.success?
  output.strip
end

def merging?
  File.exist?(git('rev-parse', '--git-path', 'MERGE_HEAD'))
end

def merge_latest_release
  if merging? || !git('status', '--porcelain', '--', '.').empty?
    abort '未コミットの変更または進行中のマージがあります。git status を確認してください。'
  end

  upstream = git('remote').split.include?('upstream') ? 'upstream' : UPSTREAM_URL
  tags = git('ls-remote', '--tags', '--refs', upstream)
  versions = tags.scan(%r{refs/tags/(\d+\.\d+\.\d+)$}).flatten
  version = versions.max_by { |v| Gem::Version.new(v) }
  abort '本家の安定版タグが見つかりません。' unless version

  ref = "refs/tags/#{version}"
  sh 'git', 'fetch', '--no-tags', upstream, "#{ref}:#{ref}"
  sh 'git', 'merge', '--no-ff', '--no-commit', ref
  unless manifest.fetch('version') == version
    abort '本家のタグと manifest.json のバージョンが一致しません。'
  end
  version
end

def manifest(dir = '.')
  JSON.parse(File.read(File.join(dir, 'manifest.json')))
end

def build_ja
  sh 'pnpm', 'install', '--frozen-lockfile'
  sh 'pnpm', 'test'
  sh 'node', 'build-ja.mjs'

  source = manifest
  unless source.fetch('id') == 'omnisearch' &&
         manifest('dist') == source.merge('name' => 'Omnisearch JA') &&
         File.binread('dist/main.js').include?('ja-substring-') &&
         File.size?('dist/styles.css')
    abort '日本語版のビルド結果を確認できません。'
  end
end

def install_plugin(dir)
  current = manifest(dir)
  abort 'インストール先のプラグイン ID が違います。' unless current['id'] == 'omnisearch'
  if Gem::Version.new(current.fetch('version')) > Gem::Version.new(manifest.fetch('version'))
    abort '保管庫にある Omnisearch のほうが新しいため、更新を中止しました。'
  end
  if PLUGIN_FILES.all? { |f| FileUtils.compare_file("dist/#{f}", File.join(dir, f)) }
    puts '保管庫には同じ日本語版が入っています。'
    return
  end

  FileUtils.mkdir_p '.omnisearch-backups'
  backup = Dir.mktmpdir('omnisearch-', '.omnisearch-backups')
  FileUtils.cp(PLUGIN_FILES.map { |f| File.join(dir, f) }, backup)
  puts "更新前のファイルを #{backup} に保存しました。"

  # Stage on the same filesystem so each rename is atomic. Replace the manifest last.
  Dir.mktmpdir('.omnisearch-', dir) do |stage|
    FileUtils.cp(PLUGIN_FILES.map { |f| "dist/#{f}" }, stage)
    replaced = []
    begin
      PLUGIN_FILES.each do |file|
        File.rename(File.join(stage, file), File.join(dir, file))
        replaced << file
      end
    rescue SystemCallError
      replaced.each { |file| FileUtils.cp(File.join(backup, file), dir) }
      raise
    end
  end
  puts "Omnisearch JA #{manifest.fetch('version')} を #{dir} にインストールしました。"
  true
end

def reload_plugin(vault)
  cli = ['obsidian', "vault=#{File.basename(vault)}"]
  path, status = Open3.capture2(*cli, 'vault', 'info=path')
  if status.success? && File.identical?(vault, path.strip)
    output, status = Open3.capture2(*cli, 'plugin:reload', 'id=omnisearch')
    puts output
    return if status.success? && output.match?(/^Reloaded: omnisearch$/i)
  end
  warn '再読み込みを確認できません。Obsidian を再起動してください。'
rescue Errno::ENOENT
  warn 'Obsidian CLI が見つかりません。Obsidian を再起動してください。'
end

def install_ja
  vault = File.realpath(File.expand_path(ENV.fetch('VAULT', '~/obsidian')))
  dir = File.join(vault, '.obsidian', 'plugins', 'omnisearch')
  abort "#{dir} に Omnisearch が見つかりません。" unless File.file?(File.join(dir, 'manifest.json'))
  return unless install_plugin(dir)

  if ENV['RELOAD'] == '0'
    puts 'Obsidian を再起動してください。'
  else
    reload_plugin(vault)
  end
end

desc '依存パッケージを取得し、テストを実行して日本語版を dist/ にビルドする'
task(:build) { build_ja }

desc '現在のコードをテストしてビルドし、保管庫に反映する（VAULT=~/obsidian）'
task(install: :build) { install_ja }

desc '本家の最新安定版をマージし、テストとビルドに成功したらコミットして保管庫に反映する'
task :update do
  version = merge_latest_release
  build_ja
  if merging?
    sh 'git', 'commit', '-m', "Merge upstream Omnisearch #{version} into Omnisearch JA"
  end
  install_ja
end
