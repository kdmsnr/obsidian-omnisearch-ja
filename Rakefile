# frozen_string_literal: true

require 'json'
require 'open3'
require 'tmpdir'

PLUGIN_FILES = %w[main.js styles.css manifest.json].freeze
JA_ID = 'omnisearch-ja'
JA_NAME = 'Omnisearch JA'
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
  sh 'pnpm', 'run', 'build'

  source = manifest
  unless source.fetch('id') == 'omnisearch' &&
         manifest('dist') == source.merge('id' => JA_ID, 'name' => JA_NAME) &&
         File.binread('dist/main.js').include?('ja-substring-') &&
         File.size?('dist/styles.css')
    abort '日本語版のビルド結果を確認できません。'
  end
end

def first_install(plugins)
  # Publish the complete plugin directory at once. Never overwrite upstream.
  Dir.mktmpdir('.omnisearch-', plugins) do |stage|
    target = File.join(stage, JA_ID)
    Dir.mkdir(target)
    FileUtils.cp(PLUGIN_FILES.map { |f| "dist/#{f}" }, target)
    original = File.join(plugins, 'omnisearch')
    settings = File.join(original, 'data.json')
    if File.file?(settings) && File.file?(File.join(original, 'manifest.json')) &&
       manifest(original)['id'] == 'omnisearch'
      FileUtils.cp(settings, target)
    end
    File.rename(target, File.join(plugins, JA_ID))
  end
  puts "#{JA_NAME} をインストールしました。Obsidian で Omnisearch を無効にし、#{JA_NAME} を有効にしてください。"
end

def update_plugin(dir)
  current = manifest(dir)
  abort 'インストール先のプラグイン ID が違います。' unless current['id'] == JA_ID
  if Gem::Version.new(current.fetch('version')) > Gem::Version.new(manifest.fetch('version'))
    abort '保管庫にある Omnisearch JA のほうが新しいため、更新を中止しました。'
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
    output, status = Open3.capture2(*cli, 'plugin:reload', "id=#{JA_ID}")
    puts output
    return if status.success? && output.match?(/^Reloaded: #{JA_ID}$/i)
  end
  warn '再読み込みを確認できません。Obsidian を再起動してください。'
rescue Errno::ENOENT
  warn 'Obsidian CLI が見つかりません。Obsidian を再起動してください。'
end

def install_ja
  vault = File.realpath(File.expand_path(ENV.fetch('VAULT', '~/obsidian')))
  config = File.join(vault, '.obsidian')
  abort "#{config} が見つかりません。" unless File.directory?(config)
  plugins = File.join(config, 'plugins')
  FileUtils.mkdir_p(plugins)
  dir = File.join(plugins, JA_ID)
  abort 'インストール先がシンボリックリンクです。' if File.symlink?(dir)
  return first_install(plugins) unless File.exist?(dir)
  abort "#{dir} に manifest.json が見つかりません。" unless File.file?(File.join(dir, 'manifest.json'))
  return unless update_plugin(dir)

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
